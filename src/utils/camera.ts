export type CameraFacing = "user" | "environment";

export interface CameraSession {
  video: HTMLVideoElement;
  deviceId: string | undefined;
  isMirrored: boolean;
  stop: () => void;
}

interface CameraRequest {
  facing: CameraFacing;
  deviceId?: string;
  isSwitching: boolean;
  onEnded: () => void;
}

const VIDEO_SIZE = { width: { ideal: 1920 }, height: { ideal: 1080 } };

const isSupported = () =>
  window.isSecureContext && Boolean(navigator.mediaDevices?.getUserMedia);

const stopStream = (stream: MediaStream) =>
  stream.getTracks().forEach((track) => track.stop());

const requestStream = (video: MediaTrackConstraints) =>
  navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { ...video, ...VIDEO_SIZE },
  });

const getCameras = async () =>
  (await navigator.mediaDevices.enumerateDevices().catch(() => [])).filter(
    ({ kind }) => kind === "videoinput",
  );

const requestOtherStream = async (
  facing: CameraFacing,
  currentDeviceId?: string,
) => {
  try {
    return await requestStream({ facingMode: { exact: facing } });
  } catch (error) {
    const other = (await getCameras()).find(
      ({ deviceId }) => deviceId && deviceId !== currentDeviceId,
    );
    if (!other) throw error;
    return requestStream({ deviceId: { exact: other.deviceId } });
  }
};

const createVideo = (stream: MediaStream) => {
  const video = document.createElement("video");
  video.playsInline = true;
  video.muted = true;
  video.autoplay = true;
  video.setAttribute("playsinline", "");
  video.setAttribute("muted", "");
  video.setAttribute("aria-hidden", "true");
  Object.assign(video.style, {
    position: "fixed",
    top: "0",
    left: "0",
    width: "1px",
    height: "1px",
    opacity: "0",
    pointerEvents: "none",
  });
  video.srcObject = stream;
  document.body.appendChild(video);
  return video;
};

export const hasManyCameras = async () => (await getCameras()).length > 1;

export const openCamera = async ({
  facing,
  deviceId,
  isSwitching,
  onEnded,
}: CameraRequest): Promise<CameraSession> => {
  if (!isSupported()) {
    throw new DOMException("Câmera indisponível", "NotSupportedError");
  }

  const stream = await (isSwitching
    ? requestOtherStream(facing, deviceId)
    : requestStream({
        facingMode: facing,
        ...(deviceId && { deviceId: { ideal: deviceId } }),
      }));
  const [track] = stream.getVideoTracks();
  const settings = track.getSettings();
  const video = createVideo(stream);
  track.addEventListener("ended", onEnded);

  const stop = () => {
    track.removeEventListener("ended", onEnded);
    stopStream(stream);
    video.srcObject = null;
    video.remove();
  };

  try {
    await video.play();
  } catch (error) {
    stop();
    throw error;
  }

  return {
    video,
    deviceId: settings.deviceId,
    isMirrored: (settings.facingMode ?? facing) === "user",
    stop,
  };
};

export const getCameraMessage = (error: unknown) => {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotSupportedError") {
    return "A câmera só funciona em um navegador atual e com conexão segura (HTTPS). Você ainda pode enviar uma foto.";
  }
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "O acesso à câmera foi negado. Libere a permissão no navegador ou envie uma foto.";
  }
  if (name === "NotFoundError" || name === "OverconstrainedError") {
    return "Nenhuma câmera foi encontrada neste aparelho. Você ainda pode enviar uma foto.";
  }
  return "Não foi possível abrir a câmera. Veja se outro app está usando e tente de novo.";
};
