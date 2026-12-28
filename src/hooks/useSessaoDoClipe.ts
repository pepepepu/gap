import { useEffect } from "react";
import type { Screen } from "../constants/modos";
import { useLacunaStore } from "../store/useLacunaStore";
import { loadVideo } from "../utils/midia";
import { cancelMediaLoad, runMediaLoad } from "./carregamentoDeMidia";
import { useMiniaturas } from "./useMiniaturas";
import { confirmExit } from "./useNavegacao";

const reopenClip = async (signal: AbortSignal) => {
  const { getState } = useLacunaStore;
  const { clip, mediaFile, mediaName } = getState();
  if (!clip || !mediaFile) return;

  try {
    const media = await loadVideo(mediaFile, mediaName ?? "", signal, {
      trim: clip,
    });
    if (signal.aborted || getState().mediaFile !== mediaFile) {
      media.clip?.player?.dispose();
      return;
    }
    getState().resumeClip(media);
  } catch {
    if (signal.aborted) {
      if (getState().screen === "galeria") confirmExit();
      return;
    }
    getState().closeMedia();
    getState().setNotice("Não foi possível reabrir o vídeo. Envie de novo.");
  }
};

export const useSessaoDoClipe = (screen: Screen) => {
  const isActive = screen === "galeria";
  const isClosed = useLacunaStore(
    ({ clip }) => clip !== null && clip.player === null,
  );

  useEffect(() => {
    const unsubscribe = useLacunaStore.subscribe((state, previous) => {
      (["clip", "liveClip"] as const).forEach((key) => {
        const player = previous[key]?.player;
        if (player && player !== state[key]?.player) player.dispose();
      });
    });
    return () => {
      unsubscribe();
      const { clip, liveClip } = useLacunaStore.getState();
      [clip, liveClip].forEach((current) => current?.player?.dispose());
      useLacunaStore.getState().suspendClips();
    };
  }, []);

  useEffect(() => cancelMediaLoad, [screen]);

  useEffect(() => {
    if (isActive && isClosed) void runMediaLoad(reopenClip);
  }, [isActive, isClosed]);

  useMiniaturas();
};
