const FAST_DISTANCE = 1;
const LOST_SEEK_LIMIT = 1000;

export interface SeekQueue {
  seek: (time: number) => void;
  stop: () => void;
  dispose: () => void;
}

export const createSeekQueue = (
  video: HTMLVideoElement,
  onFrame: () => void,
): SeekQueue => {
  let isActive = false;
  let seekInFlight = false;
  let isApproximate = false;
  let pendingSeekTime: number | null = null;
  let requestedTime: number | null = null;
  let requestedAt = 0;

  const request = (time: number, canApproximate: boolean) => {
    const isFar = Math.abs(video.currentTime - time) > FAST_DISTANCE;
    isApproximate =
      canApproximate && isFar && typeof video.fastSeek === "function";
    seekInFlight = true;
    requestedTime = time;
    requestedAt = performance.now();
    if (isApproximate) video.fastSeek(time);
    else video.currentTime = time;
  };

  const handleSeeked = () => {
    seekInFlight = false;
    if (!isActive) return;
    onFrame();
    const next = pendingSeekTime;
    pendingSeekTime = null;
    if (next !== null && next !== requestedTime) request(next, true);
    else if (isApproximate && requestedTime !== null) {
      request(requestedTime, false);
    }
  };
  video.addEventListener("seeked", handleSeeked);

  const stop = () => {
    isActive = false;
    isApproximate = false;
    pendingSeekTime = null;
    requestedTime = null;
  };

  return {
    seek: (time) => {
      isActive = true;
      const isLost =
        !video.seeking && performance.now() - requestedAt > LOST_SEEK_LIMIT;
      if (video.seeking || (seekInFlight && !isLost)) {
        pendingSeekTime = time;
        return;
      }
      if (time !== requestedTime) request(time, true);
    },
    stop,
    dispose: () => {
      stop();
      video.removeEventListener("seeked", handleSeeked);
    },
  };
};
