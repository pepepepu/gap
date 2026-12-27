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

let layer: HTMLCanvasElement | null = null;

const createLayer = () => {
  const canvas = document.createElement("canvas");
  canvas.width = VIDEO_SIZE.width + MARGIN;
  canvas.height = VIDEO_SIZE.height + MARGIN;
  const context = canvas.getContext("2d");
  if (!context) return canvas;

  const scale = VIDEO_SIZE.width / FORMAT_DIMENSIONS["9:16"].width;
  context.scale(scale, scale);
  drawGrain(context, FULL_GRAIN, canvas.width / scale, canvas.height / scale);
  return canvas;
};

export const drawPageGrain = (
  context: CanvasRenderingContext2D,
  grain: number,
  step: number,
) => {
  if (grain <= 0) return;

  layer ??= createLayer();
  const { width, height } = VIDEO_SIZE;
  const { x, y } = SHIFTS[step % SHIFTS.length];
  context.globalAlpha = grain / FULL_GRAIN;
  context.drawImage(layer, x, y, width, height, 0, 0, width, height);
  context.globalAlpha = 1;
};

export const releasePageGrain = () => {
  if (layer) releaseCanvas(layer);
  layer = null;
  releaseGrain();
};
