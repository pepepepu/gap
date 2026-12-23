import type { Composition, Finish, Shape } from "../constants/composicao";
import { theme } from "../styles/theme";
import { getLuminance } from "../utils/cor";
import { traceShape } from "./forma";
import type { Area } from "./geometria";

const STICKER_BORDER = 0.07;
const STICKER_SHADOW = "rgba(20, 20, 22, 0.42)";
const STICKER_OUTLINE = "rgba(20, 20, 22, 0.22)";
const HOLE_SHADOW = "rgba(20, 20, 22, 0.6)";
const LIGHT_BACKGROUND = 0.7;
const MITER_LIMIT = 4;

const STICKER_MARGIN: Record<Shape, number> = {
  quadrado: 1,
  circulo: 1,
  triangulo: 1.7,
  estrela: 2.8,
};

interface Cutout {
  x: number;
  y: number;
  size: number;
}

export type PhotoPainter = (
  context: CanvasRenderingContext2D,
  area: Area,
) => void;

const getPixelScale = (context: CanvasRenderingContext2D) =>
  context.getTransform().a;

const setShadow = (
  context: CanvasRenderingContext2D,
  color: string,
  blur: number,
  offset: number,
) => {
  const scale = getPixelScale(context);
  context.shadowColor = color;
  context.shadowBlur = blur * scale;
  context.shadowOffsetX = 0;
  context.shadowOffsetY = offset * scale;
};

const clearShadow = (context: CanvasRenderingContext2D) => {
  context.shadowColor = "transparent";
  context.shadowBlur = 0;
  context.shadowOffsetY = 0;
};

const strokeCutLine = (
  context: CanvasRenderingContext2D,
  { shape, textColor }: Composition,
  { x, y, size }: Cutout,
) => {
  const width = Math.min(2.4, Math.max(0.8, size * 0.035));

  context.beginPath();
  traceShape(context, shape, x, y, size);
  context.lineJoin = "miter";
  context.lineWidth = width;
  context.setLineDash([width * 3, width * 2.2]);
  context.strokeStyle = textColor;
  context.stroke();
  context.setLineDash([]);
};

const drawStickerBase = (
  context: CanvasRenderingContext2D,
  { bgColor, shape }: Composition,
  { x, y, size }: Cutout,
) => {
  const border = size * STICKER_BORDER;
  const outline = Math.max(0.5, size * 0.012);

  context.beginPath();
  traceShape(context, shape, x, y, size);
  context.lineJoin = "miter";
  context.miterLimit = MITER_LIMIT;

  setShadow(context, STICKER_SHADOW, size * 0.12, size * 0.05);
  context.strokeStyle = theme.colors.surface;
  context.lineWidth = border * 2;
  context.stroke();
  clearShadow(context);

  if (getLuminance(bgColor) > LIGHT_BACKGROUND) {
    context.strokeStyle = STICKER_OUTLINE;
    context.lineWidth = (border + outline) * 2;
    context.stroke();
    context.strokeStyle = theme.colors.surface;
    context.lineWidth = border * 2;
    context.stroke();
  }

  context.fillStyle = theme.colors.surface;
  context.fill();
};

const drawHoleShadow = (
  context: CanvasRenderingContext2D,
  { shape }: Composition,
  { x, y, size }: Cutout,
) => {
  context.save();
  context.beginPath();
  traceShape(context, shape, x, y, size);
  context.clip();

  setShadow(context, HOLE_SHADOW, size * 0.16, size * 0.06);
  context.beginPath();
  context.rect(x - size, y - size, size * 3, size * 3);
  traceShape(context, shape, x, y, size);
  context.fillStyle = theme.colors.ink;
  context.fill("evenodd");
  context.restore();
};

export const getFinishMargin = (finish: Finish, shape: Shape, size: number) =>
  finish === "adesivo" ? size * STICKER_BORDER * STICKER_MARGIN[shape] : 0;

export const drawHole = (
  context: CanvasRenderingContext2D,
  composition: Composition,
  cutout: Cutout,
) => {
  context.save();
  context.beginPath();
  traceShape(context, composition.shape, cutout.x, cutout.y, cutout.size);
  context.fillStyle = composition.bgColor;
  context.fill();

  if (composition.finish === "adesivo") {
    drawHoleShadow(context, composition, cutout);
  }
  if (composition.finish === "tracejado") {
    strokeCutLine(context, composition, cutout);
  }
  context.restore();
};

export const drawPiece = (
  context: CanvasRenderingContext2D,
  composition: Composition,
  cutout: Cutout,
  photoArea: Area,
  paintPhoto: PhotoPainter,
) => {
  context.save();
  if (composition.finish === "adesivo") {
    drawStickerBase(context, composition, cutout);
  }

  context.save();
  context.beginPath();
  traceShape(context, composition.shape, cutout.x, cutout.y, cutout.size);
  context.clip();
  paintPhoto(context, photoArea);
  context.restore();

  if (composition.finish === "tracejado") {
    strokeCutLine(context, composition, cutout);
  }
  context.restore();
};
