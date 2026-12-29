import { moveVideo } from "./clipe";

const FRAME_INTERVAL = 1000 / 30 - 4;

export const START_TOLERANCE = 0.05;

interface PlaybackOptions {
  getRange: () => { start: number; end: number };
  onFrame: () => void;
  onBlocked: () => void;
}

export const playRange = (
  video: HTMLVideoElement,
  { getRange, onFrame, onBlocked }: PlaybackOptions,
) => {
  let animationId = 0;
  let lastDraw = 0;
  let lastTime = -1;
  let isActive = true;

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

    const { start, end } = getRange();
    const isOutside =
      video.ended ||
      video.currentTime >= end ||
      video.currentTime < start - START_TOLERANCE;
    if (isOutside) {
      moveVideo(video, start);
      if (video.paused) resume();
      return;
    }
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

  resume();
  animationId = requestAnimationFrame(tick);
  document.addEventListener("visibilitychange", handleVisibility);
  return () => {
    isActive = false;
    cancelAnimationFrame(animationId);
    document.removeEventListener("visibilitychange", handleVisibility);
    video.pause();
  };
};
