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
import { releaseCanvas } from "../utils/imagem";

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

const createCameraController = () => {
  const { getState, setState } = useLacunaStore;
  let session: CameraSession | null = null;
  let frame: HTMLCanvasElement | null = null;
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

  const close = () => {
    requestId += 1;
    requestedFacing = null;
    stopLoop();
    session?.stop();
    session = null;
  };

  const discardFrame = () => {
    if (frame) releaseCanvas(frame);
    frame = null;
    lastFacing = null;
    lastDeviceId = undefined;
  };

  const interrupt = (message: string) => {
    const { liveSource, stopLive, setNotice } = getState();
    close();
    if (liveSource) setState({ liveMode: "paused" });
    else stopLive();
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
          if (isCurrent()) {
            interrupt(
              "A câmera foi interrompida. Toque em Retomar para voltar.",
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

  const sync = () => {
    const { liveMode, cameraFacing } = getState();
    const isVisible = document.visibilityState === "visible";
    const needsCamera =
      liveMode !== "off" &&
      isVisible &&
      (liveMode !== "paused" || session !== null);

    if (!needsCamera) {
      if (session || requestedFacing) close();
      if (liveMode === "off") discardFrame();
      return;
    }
    if (requestedFacing !== cameraFacing) {
      void open(cameraFacing);
      return;
    }

    const isRendering = animationId !== 0;
    if (session && liveMode !== "paused" && !isRendering) renderFrame();
    if (liveMode === "paused" && isRendering) stopLoop();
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
