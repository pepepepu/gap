import { copyVideoFrame, moveVideo, type ClipPlayer } from "./clipe";

const PREVIEW_SIZE = 720;

export interface Scrubber {
  seek: (time: number) => void;
  stop: () => void;
  dispose: () => void;
}

export const createScrubber = (
  player: ClipPlayer,
  onFrame: (frame: HTMLCanvasElement) => void,
): Scrubber => {
  const { video, frame } = player;
  let target: number | null = null;
  let requested: number | null = null;

  const request = () => {
    if (target === null || target === requested) return;
    requested = target;
    moveVideo(video, target);
  };

  const handleSeeked = () => {
    if (target === null) return;
    copyVideoFrame(player, frame, PREVIEW_SIZE);
    onFrame(frame);
    request();
  };
  video.addEventListener("seeked", handleSeeked);

  const stop = () => {
    target = null;
    requested = null;
  };

  return {
    seek: (time) => {
      target = time;
      if (!video.seeking) request();
    },
    stop,
    dispose: () => {
      stop();
      video.removeEventListener("seeked", handleSeeked);
    },
  };
};
