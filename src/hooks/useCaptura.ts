import { useLacunaStore } from "../store/useLacunaStore";
import { extractColors } from "../utils/paleta";

export const useCaptura = () => {
  const liveMode = useLacunaStore((state) => state.liveMode);
  const canSwitchCamera = useLacunaStore((state) => state.canSwitchCamera);
  const startLive = useLacunaStore((state) => state.startLive);
  const switchCamera = useLacunaStore((state) => state.switchCamera);

  const capture = () => {
    const { liveSource, capturePhoto } = useLacunaStore.getState();
    if (liveSource) capturePhoto(extractColors(liveSource));
  };

  return { liveMode, canSwitchCamera, startLive, switchCamera, capture };
};
