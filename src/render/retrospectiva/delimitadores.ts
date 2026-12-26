import type { GapSymbol } from "../../constants/retrospectiva";
import type { Area, Point } from "../geometria";

interface SymbolShape {
  width: number;
  height: number;
  lines: [number, number][][];
  isCurved?: boolean;
  isRepeated?: boolean;
}

const SHAPES: Record<GapSymbol, SymbolShape> = {
  "[]": {
    width: 0.15,
    height: 1.12,
    lines: [
      [
        [1, 0],
        [0, 0],
        [0, 1],
        [1, 1],
      ],
    ],
  },
  "{}": {
    width: 0.19,
    height: 1.12,
    lines: [
      [
        [1, 0],
        [0.45, 0],
        [0.45, 0.42],
        [0, 0.5],
        [0.45, 0.58],
        [0.45, 1],
        [1, 1],
      ],
    ],
  },
  "()": {
    width: 0.15,
    height: 1.12,
    isCurved: true,
    lines: [
      [
        [1, 0],
        [-0.35, 0.5],
        [1, 1],
      ],
    ],
  },
  "<>": {
    width: 0.2,
    height: 0.6,
    lines: [
      [
        [1, 0],
        [0, 0.5],
        [1, 1],
      ],
    ],
  },
  "//": {
    width: 0.3,
    height: 1.12,
    isRepeated: true,
    lines: [
      [
        [1, 0],
        [0, 1],
      ],
    ],
  },
  "**": {
    width: 0.25,
    height: 0.29,
    lines: [
      [
        [0.5, 0],
        [0.5, 1],
      ],
      [
        [0, 0.25],
        [1, 0.75],
      ],
      [
        [1, 0.25],
        [0, 0.75],
      ],
    ],
  },
};

export const getSymbolWidth = (symbol: GapSymbol) => SHAPES[symbol].width;

export const drawDelimiter = (
  context: CanvasRenderingContext2D,
  symbol: GapSymbol,
  side: "left" | "right",
  { x, y, width, height }: Area,
  thickness: number,
) => {
  const shape = SHAPES[symbol];
  const isMirrored = side === "right" && !shape.isRepeated;
  const inset = thickness / 2;
  const innerWidth = width - thickness;
  const innerHeight = height * shape.height - thickness;
  const top = y + (height - innerHeight) / 2;

  const getPoint = ([column, row]: [number, number]): Point => ({
    x: x + inset + (isMirrored ? 1 - column : column) * innerWidth,
    y: top + row * innerHeight,
  });

  context.lineWidth = thickness;
  context.lineJoin = "miter";
  context.lineCap = "butt";
  context.miterLimit = 10;
  context.beginPath();
  shape.lines.forEach((line) => {
    const [start, ...others] = line.map(getPoint);
    context.moveTo(start.x, start.y);
    if (shape.isCurved) {
      const [control, end] = others;
      context.quadraticCurveTo(control.x, control.y, end.x, end.y);
      return;
    }
    others.forEach((point) => context.lineTo(point.x, point.y));
  });
  context.stroke();
};
