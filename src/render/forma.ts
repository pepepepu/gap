import { SHAPE_POINTS, type Shape } from "../constants/composicao";
import type { Area } from "./geometria";

export const traceShape = (
  context: CanvasRenderingContext2D,
  shape: Shape,
  x: number,
  y: number,
  size: number,
) => {
  if (shape === "circulo") {
    context.moveTo(x + size, y + size / 2);
    context.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
    context.closePath();
    return;
  }
  SHAPE_POINTS[shape].forEach(([pointX, pointY], index) => {
    const vertexX = x + (pointX / 100) * size;
    const vertexY = y + (pointY / 100) * size;
    if (index === 0) context.moveTo(vertexX, vertexY);
    else context.lineTo(vertexX, vertexY);
  });
  context.closePath();
};

export const clipArea = (
  context: CanvasRenderingContext2D,
  area: Area,
  draw: () => void,
) => {
  context.save();
  context.beginPath();
  context.rect(area.x, area.y, area.width, area.height);
  context.clip();
  draw();
  context.restore();
};
