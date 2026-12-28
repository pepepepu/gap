import { openPlayer, seekVideo, type ClipPlayer } from "./clipe";

export const THUMBNAIL_COUNT = 9;
const CELL_WIDTH = 64;
const CELL_HEIGHT = 80;

export const getThumbnailTimes = (duration: number, count = THUMBNAIL_COUNT) =>
  Array.from(
    { length: count },
    (_, index) => ((index + 0.5) * duration) / count,
  );

export const createFilmstrip = () => {
  const canvas = document.createElement("canvas");
  canvas.width = CELL_WIDTH * THUMBNAIL_COUNT;
  canvas.height = CELL_HEIGHT;
  return canvas;
};

const drawThumbnail = (
  context: CanvasRenderingContext2D,
  { video, isMirrored }: ClipPlayer,
  index: number,
) => {
  const { videoWidth, videoHeight } = video;
  const scale = Math.max(CELL_WIDTH / videoWidth, CELL_HEIGHT / videoHeight);
  const width = CELL_WIDTH / scale;
  const height = CELL_HEIGHT / scale;

  context.save();
  context.translate((index + (isMirrored ? 1 : 0)) * CELL_WIDTH, 0);
  if (isMirrored) context.scale(-1, 1);
  context.drawImage(
    video,
    (videoWidth - width) / 2,
    (videoHeight - height) / 2,
    width,
    height,
    0,
    0,
    CELL_WIDTH,
    CELL_HEIGHT,
  );
  context.restore();
};

export const drawFilmstrip = async (
  canvas: HTMLCanvasElement,
  { file, isMirrored }: ClipPlayer,
  signal: AbortSignal,
) => {
  const context = canvas.getContext("2d");
  if (!context) return;

  const { player, duration } = await openPlayer(file, signal, isMirrored);
  try {
    for (const [index, time] of getThumbnailTimes(duration).entries()) {
      await seekVideo(player.video, time, signal);
      drawThumbnail(context, player, index);
    }
  } finally {
    player.dispose();
  }
};
