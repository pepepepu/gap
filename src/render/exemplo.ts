import type { Position } from "../constants/composicao";
import { theme } from "../styles/theme";
import { createRandomPositions } from "../utils/composicao";
import type { Area } from "./geometria";

type Shape = "quarto" | "disco" | "arco" | "listras" | "diagonal" | "bloco";

interface Tile {
  shape: Shape;
  color: string;
  paper: string;
  turns?: number;
}

const TILE_PIXELS = 360;
const { ink, background: paper, cyan } = theme.colors;
const RED = "#FF2A2A";
const YELLOW = "#FFD600";
const BLUE = "#1A5CFF";

const TILES: Tile[] = [
  { shape: "quarto", color: RED, paper, turns: 0 },
  { shape: "listras", color: ink, paper },
  { shape: "disco", color: YELLOW, paper: BLUE },
  { shape: "quarto", color: paper, paper: ink, turns: 1 },
  { shape: "diagonal", color: BLUE, paper: YELLOW, turns: 0 },
  { shape: "arco", color: RED, paper: ink, turns: 0 },
  { shape: "quarto", color: ink, paper, turns: 2 },
  { shape: "disco", color: cyan, paper: RED },
  { shape: "listras", color: BLUE, paper, turns: 1 },
  { shape: "quarto", color: YELLOW, paper: ink, turns: 3 },
  { shape: "bloco", color: RED, paper },
  { shape: "arco", color: paper, paper: BLUE, turns: 2 },
  { shape: "diagonal", color: ink, paper, turns: 1 },
  { shape: "disco", color: RED, paper: YELLOW },
];

const EXAMPLE_POSITIONS: Position[] = [
  { x: 17, y: 34 },
  { x: 70, y: 25 },
  { x: 62, y: 68 },
  { x: 34, y: 76 },
];

export const createExamplePositions = (): Position[] => [
  ...EXAMPLE_POSITIONS,
  ...createRandomPositions().slice(EXAMPLE_POSITIONS.length),
];

export const getExampleGrid = ({
  width,
  height,
}: Pick<Area, "width" | "height">) => {
  const isWide = width >= height;
  const length = Math.max(
    2,
    Math.round((Math.max(width, height) / Math.min(width, height)) * 2),
  );
  return isWide ? { columns: length, rows: 2 } : { columns: 2, rows: length };
};

const paintShape = (context: CanvasRenderingContext2D, shape: Shape) => {
  context.beginPath();
  if (shape === "quarto") {
    context.moveTo(0, 0);
    context.arc(0, 0, 1, 0, Math.PI / 2);
  } else if (shape === "disco") {
    context.arc(0.5, 0.5, 0.36, 0, Math.PI * 2);
  } else if (shape === "arco") {
    context.arc(0.5, 1, 0.5, Math.PI, 0);
    context.arc(0.5, 1, 0.2, 0, Math.PI, true);
  } else if (shape === "listras") {
    for (let stripe = 0; stripe < 4; stripe += 1) {
      context.rect(0, stripe / 4, 1, 1 / 8);
    }
  } else if (shape === "diagonal") {
    context.moveTo(0, 0);
    context.lineTo(1, 1);
    context.lineTo(0, 1);
  } else {
    context.rect(0.25, 0.25, 0.5, 0.5);
  }
  context.fill();
};

const paintTile = (
  context: CanvasRenderingContext2D,
  { shape, color, paper: tilePaper, turns = 0 }: Tile,
) => {
  context.fillStyle = tilePaper;
  context.fillRect(0, 0, 1, 1);
  context.translate(0.5, 0.5);
  context.rotate((turns * Math.PI) / 2);
  context.translate(-0.5, -0.5);
  context.fillStyle = color;
  paintShape(context, shape);
};

export const createExample = (area: Pick<Area, "width" | "height">) => {
  const { columns, rows } = getExampleGrid(area);
  const canvas = document.createElement("canvas");
  canvas.width = columns * TILE_PIXELS;
  canvas.height = rows * TILE_PIXELS;
  const context = canvas.getContext("2d");
  if (!context) return canvas;

  Array.from({ length: columns * rows }, (_, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    context.save();
    context.translate(column * TILE_PIXELS, row * TILE_PIXELS);
    context.scale(TILE_PIXELS, TILE_PIXELS);
    paintTile(
      context,
      TILES[columns >= rows ? row * 7 + column : row * 2 + column],
    );
    context.restore();
  });
  return canvas;
};
