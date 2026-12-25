import { useLacunaStore } from "../store/useLacunaStore";
import { extractColors } from "../utils/paleta";

export const useControlesLive = () => {
  const liveMode = useLacunaStore((state) => state.liveMode);
  const canSwitchCamera = useLacunaStore((state) => state.canSwitchCamera);
  const startLive = useLacunaStore((state) => state.startLive);
  const stopLive = useLacunaStore((state) => state.stopLive);
  const setIsPaused = useLacunaStore((state) => state.setIsPaused);
  const switchCamera = useLacunaStore((state) => state.switchCamera);
  const setLiveColors = useLacunaStore((state) => state.setLiveColors);

  const isPaused = liveMode === "paused";
  const isOpening = liveMode === "opening";
  const isActive = liveMode !== "off";

  const readColors = () => {
    const { liveSource } = useLacunaStore.getState();
    if (liveSource) setLiveColors(extractColors(liveSource));
  };

  const togglePause = () => {
    setIsPaused(!isPaused);
    if (!isPaused) readColors();
  };

  return {
    isActive,
    isOpening,
    isPaused,
    isShowing: isActive && !isOpening,
    canSwitchCamera,
    toggleLive: isActive ? stopLive : startLive,
    stopLive,
    switchCamera,
    togglePause,
    readColors,
  };
};
