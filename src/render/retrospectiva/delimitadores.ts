import type { GapSymbol } from "../../constants/retrospectiva";
import type { Area } from "../geometria";

type Command =
  | ["M" | "L", number, number]
  | ["Q", number, number, number, number]
  | ["C", number, number, number, number, number, number];

interface SymbolShape {
  width: number;
  height: number;
  nest: number;
  aspect?: number;
  isRepeated?: boolean;
  join?: CanvasLineJoin;
  path: Command[];
}

const MAX_THICKNESS_SHARE = 0.18;

const SHAPES: Record<GapSymbol, SymbolShape> = {
  "[]": {
    width: 0.12,
    height: 1.12,
    nest: 0.6,
    path: [
      ["M", 1, 0],
      ["L", 0, 0],
      ["L", 0, 1],
      ["L", 1, 1],
    ],
  },
  "{}": {
    width: 0.18,
    height: 1.12,
    nest: 0.32,
    join: "bevel",
    path: [
      ["M", 1, 0],
      ["C", 0.62, 0, 0.5, 0.03, 0.5, 0.12],
      ["L", 0.5, 0.36],
      ["C", 0.5, 0.45, 0.34, 0.49, 0, 0.5],
      ["C", 0.34, 0.51, 0.5, 0.55, 0.5, 0.64],
      ["L", 0.5, 0.88],
      ["C", 0.5, 0.97, 0.62, 1, 1, 1],
    ],
  },
  "()": {
    width: 0.14,
    height: 1.12,
    nest: 0.1,
    path: [
      ["M", 1, 0],
      ["Q", -1, 0.5, 1, 1],
    ],
  },
  "<>": {
    width: 0.19,
    height: 0.57,
    nest: 0,
    aspect: 3,
    path: [
      ["M", 1, 0],
      ["L", 0, 0.5],
      ["L", 1, 1],
    ],
  },
  "//": {
    width: 0.24,
    height: 1.12,
    nest: 0,
    isRepeated: true,
    path: [
      ["M", 1, 0],
      ["L", 0, 1],
    ],
  },
  "**": {
    width: 0.24,
    height: 0.28,
    nest: 0,
    aspect: 1.16,
    path: [
      ["M", 0.5, 0],
      ["L", 0.5, 1],
      ["M", 0, 0.25],
      ["L", 1, 0.75],
      ["M", 1, 0.25],
      ["L", 0, 0.75],
    ],
  },
};

export const getSymbolWidth = (symbol: GapSymbol) => SHAPES[symbol].width;

export const getSymbolAdvance = (symbol: GapSymbol) => 1 - SHAPES[symbol].nest;

export const drawDelimiter = (
  context: CanvasRenderingContext2D,
  symbol: GapSymbol,
  side: "left" | "right",
  { x, y, width, height }: Area,
  color: string,
  maxThickness: number,
) => {
  const shape = SHAPES[symbol];
  const thickness = Math.min(maxThickness, width * MAX_THICKNESS_SHARE);
  const isMirrored = side === "right" && !shape.isRepeated;
  const inset = thickness / 2;
  const innerWidth = width - thickness;
  const symbolHeight = shape.aspect
    ? Math.min(width * shape.aspect, height * shape.height)
    : height * shape.height;
  const innerHeight = symbolHeight - thickness;
  const top = y + (height - innerHeight) / 2;
  const toX = (column: number) =>
    x + inset + (isMirrored ? 1 - column : column) * innerWidth;
  const toY = (row: number) => top + row * innerHeight;

  context.strokeStyle = color;
  context.lineWidth = thickness;
  context.lineJoin = shape.join ?? "miter";
  context.lineCap = "butt";
  context.miterLimit = 10;
  context.beginPath();
  shape.path.forEach((command) => {
    if (command[0] === "M") {
      context.moveTo(toX(command[1]), toY(command[2]));
    } else if (command[0] === "L") {
      context.lineTo(toX(command[1]), toY(command[2]));
    } else if (command[0] === "Q") {
      const [, controlX, controlY, endX, endY] = command;
      context.quadraticCurveTo(
        toX(controlX),
        toY(controlY),
        toX(endX),
        toY(endY),
      );
    } else if (command[0] === "C") {
      const [, firstX, firstY, secondX, secondY, endX, endY] = command;
      context.bezierCurveTo(
        toX(firstX),
        toY(firstY),
        toX(secondX),
        toY(secondY),
        toX(endX),
        toY(endY),
      );
    }
  });
  context.stroke();
};
