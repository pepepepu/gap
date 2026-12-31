import { FORMAT_DIMENSIONS } from "../../constants/composicao";
import { VIDEO_SIZE } from "../../constants/retrospectiva";
import { releaseCanvas } from "../../utils/imagem";
import { drawGrain, releaseGrain } from "../grao";

const FULL_GRAIN = 100;
const MARGIN = 96;
const SHIFTS = [
  { x: 0, y: 0 },
  { x: 53, y: 89 },
  { x: 96, y: 31 },
  { x: 17, y: 61 },
];

const layers = new Map<number, HTMLCanvasElement>();

const createLayer = (scale: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil((VIDEO_SIZE.width + MARGIN) * scale);
  canvas.height = Math.ceil((VIDEO_SIZE.height + MARGIN) * scale);
  const context = canvas.getContext("2d");
  if (!context) return canvas;

  const pixel = (VIDEO_SIZE.width / FORMAT_DIMENSIONS["9:16"].width) * scale;
  context.scale(pixel, pixel);
  drawGrain(context, FULL_GRAIN, canvas.width / pixel, canvas.height / pixel);
  return canvas;
};

const getLayer = (scale: number) => {
  const known = layers.get(scale);
  if (known) return known;
  layers.forEach((layer, key) => {
    if (key === 1 || scale === 1) return;
    releaseCanvas(layer);
    layers.delete(key);
  });
  const created = createLayer(scale);
  layers.set(scale, created);
  return created;
};

export const drawPageGrain = (
  context: CanvasRenderingContext2D,
  grain: number,
  step: number,
  scale = 1,
) => {
  if (grain <= 0) return;

  const { width, height } = VIDEO_SIZE;
  const { x, y } = SHIFTS[step % SHIFTS.length];
  context.globalAlpha = grain / FULL_GRAIN;
  context.drawImage(
    getLayer(scale),
    Math.round(x * scale),
    Math.round(y * scale),
    width * scale,
    height * scale,
    0,
    0,
    width,
    height,
  );
  context.globalAlpha = 1;
};

export const releasePageGrain = () => {
  layers.forEach(releaseCanvas);
  layers.clear();
  releaseGrain();
};
