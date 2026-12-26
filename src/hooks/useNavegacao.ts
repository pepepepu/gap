import { useEffect } from "react";
import type { ModeId, Screen } from "../constants/modos";
import { useLacunaStore } from "../store/useLacunaStore";

interface HistoryEntry {
  screen?: Screen;
}

const getHistoryScreen = (state: unknown): Screen =>
  (state as HistoryEntry | null)?.screen ?? "inicio";

export const openMode = (mode: ModeId) => {
  const { setScreen, startLive } = useLacunaStore.getState();
  const screen: Screen = mode === "retrospectiva" ? mode : "editor";

  window.history.pushState({ screen }, "");
  setScreen(screen, mode);
  if (mode === "live") startLive();
};

const showScreen = (screen: Screen) => {
  const { exportedArt, setScreen } = useLacunaStore.getState();
  if (exportedArt && screen !== "editor") URL.revokeObjectURL(exportedArt);
  setScreen(screen);
};

export const goHome = () => {
  const canGoBack = getHistoryScreen(window.history.state) !== "inicio";
  showScreen("inicio");
  if (canGoBack) window.history.back();
};

export const useNavegacao = () => {
  const screen = useLacunaStore((state) => state.screen);

  useEffect(() => {
    window.history.replaceState(null, "");

    const handlePopState = ({ state }: PopStateEvent) =>
      showScreen(getHistoryScreen(state));

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  return screen;
};
