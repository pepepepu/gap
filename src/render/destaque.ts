import type { Composition } from "../constants/composicao";
import { theme } from "../styles/theme";
import { clipArea, traceShape } from "./forma";
import { getCutoutCenter, type Area } from "./geometria";

const OUTER_WIDTH = 4;
const INNER_WIDTH = 2;

export const drawHighlight = (
  context: CanvasRenderingContext2D,
  { cutoutPositions, shape, size }: Composition,
  area: Area,
  index: number,
  pixel: number,
) => {
  const center = getCutoutCenter(cutoutPositions[index], area);

  clipArea(context, area, () => {
    context.beginPath();
    traceShape(context, shape, center.x - size / 2, center.y - size / 2, size);
    context.lineJoin = "miter";
    context.strokeStyle = theme.colors.ink;
    context.lineWidth = OUTER_WIDTH * pixel;
    context.stroke();
    context.strokeStyle = theme.colors.cyan;
    context.lineWidth = INNER_WIDTH * pixel;
    context.stroke();
  });
};
