import { useEffect } from "react";
import { useLacunaStore } from "../store/useLacunaStore";
import { isSameComposition, pickComposition } from "../utils/composicao";
import { createPreviewSource, releaseCanvas } from "../utils/imagem";
import { extractColors } from "../utils/paleta";
import { deleteDraft, readDraft, saveDraft } from "../utils/rascunho";

const SAVE_DELAY = 400;
const READ_LIMIT = 4000;
const SAVE_ERROR =
  "Não foi possível guardar o rascunho neste aparelho. Você pode continuar editando e exportar.";
const RESTORE_ERROR = "Não foi possível abrir o rascunho salvo.";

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
    if (!draft) return;
    try {
      const { composition, imageFile, imageName } = draft;
      const previewSource = await createPreviewSource(imageFile);
      if (isCancelled() || getState().draftStatus !== "checking") {
        releaseCanvas(previewSource);
        return;
      }
      getState().restoreDraft(
        {
          previewSource,
          imageFile,
          imageName,
          photoColors: extractColors(previewSource),
        },
        composition,
      );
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
  const { imageFile, imageName } = state;
  if (!imageFile || state.screen === "live") return;

  const composition = pickComposition(state);
  const isCurrent = () =>
    getState().imageFile === imageFile &&
    getState().screen !== "live" &&
    isSameComposition(getState(), composition);

  try {
    await saveDraft({ composition, imageFile, imageName: imageName ?? "" });
    if (isCurrent()) getState().setDraftStatus("saved");
  } catch {
    if (getState().imageFile !== imageFile) return;
    if (getState().draftStatus !== "failed" && getState().screen === "galeria")
      getState().setNotice(SAVE_ERROR);
    getState().setDraftStatus("failed");
  }
};

export const useRascunho = (isActive: boolean) => {
  const isChecking = useLacunaStore(
    (state) => state.draftStatus === "checking",
  );
  const hasUnsavedWork = useLacunaStore((state) =>
    state.imageFile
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
      if (!state.imageFile) {
        window.clearTimeout(timer);
        timer = undefined;
        return;
      }
      const isRestored = !previous.imageFile && state.draftStatus === "saved";
      const hasChanged =
        state.imageFile !== previous.imageFile ||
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
