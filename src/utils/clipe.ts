import type { Trim } from "../constants/clipe";
import { releaseCanvas } from "./imagem";
import { createHiddenVideo } from "./video";

const WAIT_LIMIT = 20000;
const MAX_FRAME_SIZE = 1280;
const SEEK_TOLERANCE = 0.0005;
const PRESENTATION_LIMIT = 80;
const SHORT_LIMIT = 24;
const MAX_MISSED_FRAMES = 3;

const missedFrames = new WeakMap<HTMLVideoElement, number>();

export interface ClipPlayer {
  video: HTMLVideoElement;
  frame: HTMLCanvasElement;
  file: Blob;
  isMirrored: boolean;
  dispose: () => void;
}

export interface VideoClip extends Trim {
  duration: number;
  player: ClipPlayer | null;
}

export const isVideoFile = ({ name, type }: File) =>
  type.startsWith("video/") ||
  (type === "" && /\.(mp4|m4v|mov|webm)$/i.test(name));

const waitFor = (
  video: HTMLVideoElement,
  events: string[],
  isReady: () => boolean,
  signal: AbortSignal,
): Promise<void> =>
  new Promise((resolve, reject) => {
    const settle = (finish: () => void) => {
      window.clearTimeout(limit);
      events.forEach((event) => video.removeEventListener(event, check));
      video.removeEventListener("error", fail);
      signal.removeEventListener("abort", cancel);
      finish();
    };
    const check = () => {
      if (isReady()) settle(resolve);
    };
    const fail = () => settle(() => reject(new Error("Falha ao ler o vídeo")));
    const cancel = () => settle(() => reject(signal.reason));
    const limit = window.setTimeout(fail, WAIT_LIMIT);

    events.forEach((event) => video.addEventListener(event, check));
    video.addEventListener("error", fail);
    signal.addEventListener("abort", cancel);
    if (signal.aborted) cancel();
    else if (video.error) fail();
    else check();
  });

const hasFrame = (video: HTMLVideoElement) =>
  video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA;

export const moveVideo = (video: HTMLVideoElement, time: number) => {
  video.currentTime = time;
};

const watchNextFrame = (video: HTMLVideoElement) => {
  if (typeof video.requestVideoFrameCallback !== "function") return null;
  let shownTime: number | null = null;
  let resume: (() => void) | null = null;
  const requestId = video.requestVideoFrameCallback((_, { mediaTime }) => {
    shownTime = mediaTime;
    missedFrames.delete(video);
    resume?.();
  });
  return () =>
    new Promise<number | null>((resolve) => {
      if (shownTime !== null) {
        resolve(shownTime);
        return;
      }
      const missed = missedFrames.get(video) ?? 0;
      const limit = window.setTimeout(
        () => {
          video.cancelVideoFrameCallback(requestId);
          missedFrames.set(video, missed + 1);
          resolve(null);
        },
        missed < MAX_MISSED_FRAMES ? PRESENTATION_LIMIT : SHORT_LIMIT,
      );
      resume = () => {
        window.clearTimeout(limit);
        resolve(shownTime);
      };
    });
};

export const seekVideo = async (
  video: HTMLVideoElement,
  time: number,
  signal: AbortSignal,
): Promise<number | null> => {
  if (!hasFrame(video)) {
    video.play().catch(() => undefined);
    await waitFor(
      video,
      ["loadeddata", "canplay", "playing"],
      () => hasFrame(video),
      signal,
    );
  }
  video.pause();
  if (video.seeking) {
    await waitFor(video, ["seeked"], () => !video.seeking, signal);
  }
  const isMoving = Math.abs(video.currentTime - time) > SEEK_TOLERANCE;
  const presented = isMoving ? watchNextFrame(video) : null;
  if (isMoving) moveVideo(video, time);
  await waitFor(
    video,
    ["seeked", "canplay"],
    () => !video.seeking && hasFrame(video),
    signal,
  );
  return presented ? presented() : null;
};

export const copyVideoFrame = (
  { video, isMirrored }: Pick<ClipPlayer, "video" | "isMirrored">,
  frame: HTMLCanvasElement,
  maxSize = MAX_FRAME_SIZE,
) => {
  const { videoWidth, videoHeight } = video;
  if (!videoWidth || !videoHeight) return;

  const scale = Math.min(1, maxSize / Math.max(videoWidth, videoHeight));
  const width = Math.round(videoWidth * scale);
  const height = Math.round(videoHeight * scale);
  if (frame.width !== width || frame.height !== height) {
    frame.width = width;
    frame.height = height;
  }
  const context = frame.getContext("2d");
  if (!context) return;
  context.setTransform(isMirrored ? -1 : 1, 0, 0, 1, isMirrored ? width : 0, 0);
  context.drawImage(video, 0, 0, width, height);
};

const readDuration = async (video: HTMLVideoElement, signal: AbortSignal) => {
  if (!Number.isFinite(video.duration)) {
    video.currentTime = Number.MAX_SAFE_INTEGER;
    await waitFor(
      video,
      ["durationchange", "seeked", "timeupdate"],
      () => Number.isFinite(video.duration),
      signal,
    );
  }
  return video.duration;
};

export const openPlayer = async (
  file: Blob,
  signal: AbortSignal,
  isMirrored = false,
) => {
  const url = URL.createObjectURL(file);
  const video = createHiddenVideo();
  const frame = document.createElement("canvas");
  const dispose = () => {
    video.pause();
    video.removeAttribute("src");
    video.load();
    video.remove();
    URL.revokeObjectURL(url);
    releaseCanvas(frame);
  };

  try {
    video.preload = "auto";
    video.src = url;
    video.load();
    await waitFor(
      video,
      ["loadedmetadata"],
      () => video.readyState >= HTMLMediaElement.HAVE_METADATA,
      signal,
    );
    const duration = await readDuration(video, signal);
    if (!video.videoWidth || duration <= 0) {
      throw new Error("Arquivo sem imagem de vídeo");
    }
    return { player: { video, frame, file, isMirrored, dispose }, duration };
  } catch (error) {
    dispose();
    throw error;
  }
};
