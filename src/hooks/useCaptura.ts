import { useLacunaStore } from "../store/useLacunaStore";
import { extractColors } from "../utils/paleta";
import { useTelaAcesa } from "./useTelaAcesa";

export const useCaptura = () => {
  const liveMode = useLacunaStore((state) => state.liveMode);
  const captureKind = useLacunaStore((state) => state.captureKind);
  const startRecording = useLacunaStore((state) => state.startRecording);
  const stopRecording = useLacunaStore((state) => state.stopRecording);
  const canSwitchCamera = useLacunaStore((state) => state.canSwitchCamera);
  const startLive = useLacunaStore((state) => state.startLive);
  const switchCamera = useLacunaStore((state) => state.switchCamera);

  useTelaAcesa(liveMode === "recording" || liveMode === "stopping");

  const capture = () => {
    const { liveSource, capturePhoto } = useLacunaStore.getState();
    if (liveSource) capturePhoto(extractColors(liveSource));
  };

  return {
    liveMode,
    captureKind,
    canSwitchCamera,
    startLive,
    switchCamera,
    capture,
    startRecording,
    stopRecording,
  };
};
