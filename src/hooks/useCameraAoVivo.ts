import { useEffect } from "react";
import { publishFrame } from "../render/quadro";
import { useLacunaStore } from "../store/useLacunaStore";
import {
  getCameraMessage,
  hasManyCameras,
  openCamera,
  type CameraFacing,
  type CameraSession,
} from "../utils/camera";
import { recordStream, type StreamRecording } from "../utils/gravacaoDaCamera";
import { releaseCanvas } from "../utils/imagem";
import { loadVideo } from "../utils/midia";
import { runMediaLoad } from "./carregamentoDeMidia";

const drawVideoFrame = (
  canvas: HTMLCanvasElement,
  { video, isMirrored }: CameraSession,
) => {
  const { videoWidth: width, videoHeight: height } = video;
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  const context = canvas.getContext("2d");
  if (!context) return;
  context.setTransform(isMirrored ? -1 : 1, 0, 0, 1, isMirrored ? width : 0, 0);
  context.drawImage(video, 0, 0, width, height);
};

const RECORDING_ERROR =
  "Não foi possível gravar o vídeo. Tente de novo ou use Foto.";

const openRecording = (video: Blob, isMirrored: boolean) =>
  runMediaLoad(async (signal) => {
    const { getState } = useLacunaStore;
    const isWaiting = () => getState().liveMode === "preparing";
    try {
      const media = await loadVideo(video, "", signal, { isMirrored });
      if (signal.aborted || !isWaiting()) media.clip?.player?.dispose();
      else getState().captureVideo(media);
    } catch {
      if (!isWaiting()) return;
      getState().startLive();
      if (!signal.aborted) getState().setNotice(RECORDING_ERROR);
    }
  });

const createCameraController = () => {
  const { getState, setState } = useLacunaStore;
  let session: CameraSession | null = null;
  let frame: HTMLCanvasElement | null = null;
  let recording: StreamRecording | null = null;
  let requestedFacing: CameraFacing | null = null;
  let lastFacing: CameraFacing | null = null;
  let lastDeviceId: string | undefined;
  let lastVideoTime = -1;
  let requestId = 0;
  let animationId = 0;

  const stopLoop = () => {
    cancelAnimationFrame(animationId);
    animationId = 0;
  };

  const cancelRecording = () => {
    const current = recording;
    recording = null;
    current?.cancel();
  };

  const close = () => {
    requestId += 1;
    cancelRecording();
    requestedFacing = null;
    stopLoop();
    session?.stop();
    session = null;
  };

  const releaseFrame = () => {
    if (frame) releaseCanvas(frame);
    frame = null;
  };

  const discardFrame = () => {
    releaseFrame();
    lastFacing = null;
    lastDeviceId = undefined;
  };

  const interrupt = (message: string) => {
    const { stopLive, setNotice } = getState();
    stopLive();
    setNotice(message);
  };

  const renderFrame = () => {
    animationId = requestAnimationFrame(renderFrame);
    if (!session) return;

    const { video } = session;
    const hasFrame =
      video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
      video.videoWidth > 0;
    if (!hasFrame || video.currentTime === lastVideoTime) return;

    lastVideoTime = video.currentTime;
    frame ??= document.createElement("canvas");
    drawVideoFrame(frame, session);
    if (getState().liveSource !== frame) {
      setState({ liveSource: frame, liveMode: "live" });
    }
    publishFrame(frame);
  };

  const open = async (facing: CameraFacing) => {
    const isSwitching = lastFacing !== null && lastFacing !== facing;
    close();
    requestedFacing = facing;
    const currentRequest = requestId;
    const isCurrent = () => currentRequest === requestId;

    try {
      const nextSession = await openCamera({
        facing,
        deviceId: lastDeviceId,
        isSwitching,
        onEnded: () => {
          if (!isCurrent()) return;
          if (recording) {
            recording.stop(true);
          } else {
            interrupt(
              "A câmera foi interrompida. Toque em Abrir câmera para voltar.",
            );
          }
        },
      });
      if (!isCurrent()) {
        nextSession.stop();
        return;
      }

      session = nextSession;
      lastFacing = facing;
      lastDeviceId = nextSession.deviceId;
      lastVideoTime = -1;
      sync();

      const canSwitchCamera = await hasManyCameras();
      if (isCurrent()) setState({ canSwitchCamera });
    } catch (error) {
      if (!isCurrent()) return;
      if (isSwitching && lastFacing) {
        close();
        setState({
          cameraFacing: lastFacing,
          canSwitchCamera: false,
          notice: "Não foi possível trocar de câmera neste aparelho.",
        });
        return;
      }
      interrupt(getCameraMessage(error));
    }
  };

  const beginRecording = ({ stream, isMirrored }: CameraSession) => {
    const current = recordStream(stream, getState().setRecordingTime);
    recording = current;
    current.result.then(
      (video) => {
        if (recording !== current) return;
        recording = null;
        setState({ liveMode: "preparing" });
        void openRecording(video, isMirrored);
      },
      () => {
        if (recording !== current) return;
        recording = null;
        setState({ liveMode: "live", notice: RECORDING_ERROR });
      },
    );
  };

  const syncRecording = () => {
    const { liveMode } = getState();
    if (liveMode !== "recording" && liveMode !== "stopping") {
      cancelRecording();
      return false;
    }
    if (!recording) {
      if (!session) {
        setState({ liveMode: "live" });
        return false;
      }
      beginRecording(session);
    }
    if (document.hidden) recording?.stop(true);
    else if (liveMode === "stopping") recording?.stop();
    return recording !== null;
  };

  const sync = () => {
    if (syncRecording()) return;
    const { liveMode, liveClip, cameraFacing } = getState();
    const needsCamera =
      (liveMode === "opening" || liveMode === "live") &&
      document.visibilityState === "visible";

    if (!needsCamera) {
      if (session || requestedFacing) close();
      if (liveMode === "off") discardFrame();
      if (liveClip) releaseFrame();
      return;
    }
    if (requestedFacing !== cameraFacing) {
      void open(cameraFacing);
      return;
    }

    if (session && animationId === 0) renderFrame();
  };

  return {
    sync,
    close,
    dispose: () => {
      close();
      discardFrame();
    },
  };
};

export const useCameraAoVivo = () => {
  useEffect(() => {
    const { sync, close, dispose } = createCameraController();
    const unsubscribe = useLacunaStore.subscribe(sync);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("pagehide", close);
    window.addEventListener("pageshow", sync);

    return () => {
      unsubscribe();
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pagehide", close);
      window.removeEventListener("pageshow", sync);
      dispose();
      useLacunaStore.getState().stopLive();
    };
  }, []);
};
