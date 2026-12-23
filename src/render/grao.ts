const TILE_SIZE = 512;
const TILE_SCALE = 0.6;
const MAX_OPACITY = 0.45;
const SEED = 1977;

let tile: HTMLCanvasElement | null = null;
const patterns = new WeakMap<CanvasRenderingContext2D, CanvasPattern>();

const createRandom = (seed: number) => {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
};

const createTile = () => {
  const canvas = document.createElement("canvas");
  canvas.width = TILE_SIZE;
  canvas.height = TILE_SIZE;
  const context = canvas.getContext("2d");
  if (!context) return canvas;

  const random = createRandom(SEED);
  const image = context.createImageData(TILE_SIZE, TILE_SIZE);
  for (let index = 0; index < image.data.length; index += 4) {
    const tone = random() < 0.5 ? 0 : 255;
    image.data[index] = tone;
    image.data[index + 1] = tone;
    image.data[index + 2] = tone;
    image.data[index + 3] = random() * 255;
  }
  context.putImageData(image, 0, 0);
  return canvas;
};

const getPattern = (context: CanvasRenderingContext2D) => {
  const cached = patterns.get(context);
  if (cached) return cached;

  tile ??= createTile();
  const pattern = context.createPattern(tile, "repeat");
  if (pattern) patterns.set(context, pattern);
  return pattern;
};

export const drawGrain = (
  context: CanvasRenderingContext2D,
  grain: number,
  width: number,
  height: number,
) => {
  if (grain <= 0) return;
  const pattern = getPattern(context);
  if (!pattern) return;

  context.save();
  context.globalAlpha = (grain / 100) * MAX_OPACITY;
  context.scale(TILE_SCALE, TILE_SCALE);
  context.fillStyle = pattern;
  context.fillRect(0, 0, width / TILE_SCALE, height / TILE_SCALE);
  context.restore();
};
