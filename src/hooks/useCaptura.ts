import { useLacunaStore, type CaptureKind } from "../store/useLacunaStore";
import { UNSUPPORTED_VIDEO_NOTICE } from "../utils/gravacao";
import { canRecordStream } from "../utils/gravacaoDaCamera";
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

  const selectKind = (kind: CaptureKind) => {
    const { setCaptureKind, setNotice } = useLacunaStore.getState();
    if (kind === "video" && !canRecordStream()) {
      setNotice(UNSUPPORTED_VIDEO_NOTICE);
      return;
    }
    setCaptureKind(kind);
  };

  return {
    liveMode,
    captureKind,
    canSwitchCamera,
    startLive,
    switchCamera,
    capture,
    selectKind,
    startRecording,
    stopRecording,
  };
};
