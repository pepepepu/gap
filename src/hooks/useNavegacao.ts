import { useEffect } from "react";
import type { ModeId, Screen } from "../constants/modos";
import {
  selectIsBusy,
  selectIsRecording,
  useLacunaStore,
} from "../store/useLacunaStore";
import { countIndexPhotos, useIndiceStore } from "../store/useIndiceStore";
import { useRetrospectivaStore } from "../store/useRetrospectivaStore";

interface HistoryEntry {
  screen?: Screen;
}

const getHistoryScreen = (state: unknown): Screen =>
  (state as HistoryEntry | null)?.screen ?? "inicio";

export const openMode = (mode: ModeId) => {
  window.history.pushState({ screen: mode }, "");
  useLacunaStore.getState().setScreen(mode);
};

const showScreen = (screen: Screen) => {
  const { exportedArt, setScreen } = useLacunaStore.getState();
  if (exportedArt) URL.revokeObjectURL(exportedArt);
  setScreen(screen);
};

const hasWorkInProgress = () => {
  const { screen, mediaFile, text } = useLacunaStore.getState();
  if (screen === "retrospectiva") {
    return useRetrospectivaStore.getState().photos.length > 0;
  }
  if (screen === "indice") {
    return countIndexPhotos(useIndiceStore.getState()) > 0;
  }
  return screen === "galeria" && (mediaFile !== null || text.trim() !== "");
};

const isExitLocked = () => {
  const state = useLacunaStore.getState();
  if (state.screen === "indice") {
    return useIndiceStore.getState().processing === "exportacao";
  }
  return (
    state.screen === "live" && (selectIsRecording(state) || selectIsBusy(state))
  );
};

export const cancelExit = () =>
  useLacunaStore.getState().setIsConfirmingExit(false);

export const confirmExit = () => {
  const canGoBack = getHistoryScreen(window.history.state) !== "inicio";
  showScreen("inicio");
  if (canGoBack) window.history.back();
};

export const goHome = () => {
  if (hasWorkInProgress()) {
    useLacunaStore.getState().setIsConfirmingExit(true);
  } else {
    confirmExit();
  }
};

export const useNavegacao = () => {
  const screen = useLacunaStore((state) => state.screen);

  useEffect(() => {
    window.history.replaceState(null, "");

    const handlePopState = ({ state }: PopStateEvent) => {
      const nextScreen = getHistoryScreen(state);
      if (nextScreen === "inicio" && isExitLocked()) {
        window.history.forward();
        return;
      }
      if (nextScreen === "inicio" && hasWorkInProgress()) {
        useLacunaStore.getState().setIsConfirmingExit(true);
        window.history.forward();
        return;
      }
      if (nextScreen !== useLacunaStore.getState().screen) {
        showScreen(nextScreen);
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  return screen;
};
