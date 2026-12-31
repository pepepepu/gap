import { copyVideoFrame, type ClipPlayer } from "./clipe";
import { createSeekQueue } from "./filaDeBusca";

const PREVIEW_SIZE = 720;

export const createScrubber = (
  player: ClipPlayer,
  onFrame: (frame: HTMLCanvasElement) => void,
) =>
  createSeekQueue(player.video, () => {
    copyVideoFrame(player, player.frame, PREVIEW_SIZE);
    onFrame(player.frame);
  });
