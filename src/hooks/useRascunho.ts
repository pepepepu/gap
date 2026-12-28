import { useEffect } from "react";
import { isSameTrim } from "../constants/clipe";
import { useLacunaStore } from "../store/useLacunaStore";
import { isSameComposition, pickComposition } from "../utils/composicao";
import { releaseCanvas } from "../utils/imagem";
import { loadPhoto, loadVideo } from "../utils/midia";
import {
  deleteDraft,
  readDraft,
  saveDraft,
  type Draft,
} from "../utils/rascunho";
import { runMediaLoad } from "./carregamentoDeMidia";
import { confirmExit } from "./useNavegacao";

const SAVE_DELAY = 400;
const READ_LIMIT = 4000;
const MAX_DRAFT_SIZE = 100 * 1024 * 1024;
const LARGE_VIDEO =
  "Este vídeo é grande demais para o rascunho. Você pode editar e exportar, mas ele se perde se fechar a página.";
const SAVE_ERROR =
  "Não foi possível guardar o rascunho neste aparelho. Você pode continuar editando e exportar.";
const RESTORE_ERROR = "Não foi possível abrir o rascunho salvo.";

const loadVideoDraft = (
  { composition, mediaFile, mediaName, trim }: Draft,
  isCancelled: () => boolean,
) =>
  runMediaLoad(async (signal) => {
    if (!trim) return;
    const { getState } = useLacunaStore;
    try {
      const media = await loadVideo(mediaFile, mediaName, signal, { trim });
      if (isCancelled() || signal.aborted) media.clip?.player?.dispose();
      else getState().restoreDraft(media, composition);
    } catch {
      if (isCancelled()) return;
      if (signal.aborted) confirmExit();
      else getState().setNotice(RESTORE_ERROR);
    }
  });

const loadDraft = async (isCancelled: () => boolean) => {
  const { getState } = useLacunaStore;
  const finish = () => {
    if (!isCancelled() && getState().draftStatus === "checking") {
      getState().setDraftStatus("empty");
    }
  };
  const limit = window.setTimeout(finish, READ_LIMIT);

  try {
    const draft = await readDraft().catch(() => null);
    window.clearTimeout(limit);
    if (!draft || isCancelled() || getState().draftStatus !== "checking") {
      return;
    }
    if (draft.trim) {
      await loadVideoDraft(draft, isCancelled);
      return;
    }
    try {
      const { composition, mediaFile, mediaName } = draft;
      const photo = await loadPhoto(mediaFile, mediaName);
      if (isCancelled() || getState().draftStatus !== "checking") {
        releaseCanvas(photo.previewSource);
        return;
      }
      getState().restoreDraft(photo, composition);
    } catch {
      await deleteDraft().catch(() => undefined);
      if (!isCancelled()) getState().setNotice(RESTORE_ERROR);
    }
  } finally {
    window.clearTimeout(limit);
    finish();
  }
};

const storeDraft = async () => {
  const { getState } = useLacunaStore;
  const state = getState();
  const { mediaFile, mediaName, clip } = state;
  if (!mediaFile || state.screen === "live") return;

  const composition = pickComposition(state);
  const isCurrent = () =>
    getState().mediaFile === mediaFile &&
    getState().screen !== "live" &&
    isSameTrim(getState().clip, clip) &&
    isSameComposition(getState(), composition);
  const isTooLarge = clip !== null && mediaFile.size > MAX_DRAFT_SIZE;
  if (isTooLarge && state.draftStatus === "failed") return;

  try {
    if (isTooLarge) {
      await deleteDraft();
      throw new Error("Vídeo grande demais para o rascunho");
    }
    await saveDraft({
      composition,
      mediaFile,
      mediaName: mediaName ?? "",
      trim: clip && { start: clip.start, length: clip.length },
    });
    if (isCurrent()) getState().setDraftStatus("saved");
  } catch {
    if (getState().mediaFile !== mediaFile) return;
    if (getState().draftStatus !== "failed" && getState().screen === "galeria")
      getState().setNotice(isTooLarge ? LARGE_VIDEO : SAVE_ERROR);
    getState().setDraftStatus("failed");
  }
};

export const useRascunho = (isActive: boolean) => {
  const isChecking = useLacunaStore(
    (state) => state.draftStatus === "checking",
  );
  const hasUnsavedWork = useLacunaStore((state) =>
    state.mediaFile
      ? state.draftStatus !== "saved"
      : isActive && state.text.trim() !== "",
  );

  useEffect(() => {
    if (!isActive || !isChecking) return;
    let isCancelled = false;
    void loadDraft(() => isCancelled);
    return () => {
      isCancelled = true;
    };
  }, [isActive, isChecking]);

  useEffect(() => {
    if (!isActive) return;
    let timer: number | undefined;

    const flush = () => {
      if (timer === undefined) return;
      window.clearTimeout(timer);
      timer = undefined;
      void storeDraft();
    };

    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(flush, SAVE_DELAY);
    };

    const handleHidden = () => {
      if (document.hidden) flush();
    };

    const unsubscribe = useLacunaStore.subscribe((state, previous) => {
      if (state.screen !== "galeria") return;
      if (!state.mediaFile) {
        window.clearTimeout(timer);
        timer = undefined;
        return;
      }
      const isRestored = !previous.mediaFile && state.draftStatus === "saved";
      const hasChanged =
        state.mediaFile !== previous.mediaFile ||
        !isSameTrim(state.clip, previous.clip) ||
        !isSameComposition(state, previous);
      if (!hasChanged || isRestored) return;

      schedule();
      if (state.draftStatus === "saved") state.setDraftStatus("pending");
    });

    if (useLacunaStore.getState().draftStatus === "pending") schedule();
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", handleHidden);

    return () => {
      unsubscribe();
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", handleHidden);
      flush();
    };
  }, [isActive]);

  useEffect(() => {
    if (!hasUnsavedWork) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsavedWork]);
};
