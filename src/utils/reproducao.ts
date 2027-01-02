import { moveVideo } from "./clipe";

const FRAME_INTERVAL = 1000 / 30 - 4;
const MIN_MEDIA_STEP = 0.02;
const CALLBACK_LIMIT = 250;

export const START_TOLERANCE = 0.05;

interface PlaybackOptions {
  getRange: () => { start: number; end: number };
  onFrame: (mediaTime?: number) => void;
  onBlocked: () => void;
  isLoop?: boolean;
}

export const playRange = (
  video: HTMLVideoElement,
  { getRange, onFrame, onBlocked, isLoop = false }: PlaybackOptions,
) => {
  let animationId = 0;
  let lastDraw = 0;
  let lastTime = -1;
  let isActive = true;
  let requestId = 0;
  let lastMedia = -1;
  const hasCallback = typeof video.requestVideoFrameCallback === "function";
  let lastCallback = hasCallback ? performance.now() : -Infinity;

  const isOutside = (time: number) => {
    const { start, end } = getRange();
    return time >= end || time < start - START_TOLERANCE;
  };

  const handleFrame: VideoFrameRequestCallback = (_, { mediaTime }) => {
    if (!isActive) return;
    requestId = video.requestVideoFrameCallback(handleFrame);
    lastCallback = performance.now();
    if (video.seeking || isOutside(mediaTime)) return;
    const step = mediaTime - lastMedia;
    if (step >= 0 && step < MIN_MEDIA_STEP) return;
    lastMedia = mediaTime;
    onFrame(mediaTime);
  };

  const resume = () => {
    video.play().catch((error: unknown) => {
      const isBlocked =
        error instanceof DOMException && error.name === "NotAllowedError";
      if (isActive && isBlocked) onBlocked();
    });
  };

  const tick = (now: number) => {
    animationId = requestAnimationFrame(tick);
    if (video.seeking) return;

    if (video.ended || isOutside(video.currentTime)) {
      moveVideo(video, getRange().start);
      if (video.paused) resume();
      return;
    }
    if (performance.now() - lastCallback < CALLBACK_LIMIT) return;
    if (now - lastDraw < FRAME_INTERVAL || video.currentTime === lastTime) {
      return;
    }
    lastDraw = now;
    lastTime = video.currentTime;
    onFrame();
  };

  const handleVisibility = () => {
    if (!document.hidden && video.paused) resume();
  };

  video.loop = isLoop;
  resume();
  if (hasCallback) requestId = video.requestVideoFrameCallback(handleFrame);
  animationId = requestAnimationFrame(tick);
  document.addEventListener("visibilitychange", handleVisibility);
  return () => {
    isActive = false;
    cancelAnimationFrame(animationId);
    if (hasCallback) video.cancelVideoFrameCallback(requestId);
    document.removeEventListener("visibilitychange", handleVisibility);
    video.pause();
    video.loop = false;
  };
};
