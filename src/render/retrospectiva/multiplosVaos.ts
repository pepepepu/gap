import {
  VIDEO_SIZE,
  type GridSize,
  type RetrospectiveScene,
} from "../../constants/retrospectiva";
import { getArtFont } from "../desenho";
import type { Area } from "../geometria";
import { getGridImages } from "./coreografia";
import {
  drawDelimiter,
  getSymbolAdvance,
  getSymbolWidth,
} from "./delimitadores";
import { PAGE_MARGIN, REFERENCE_SIZE, type ModelRenderer } from "./modelo";
import { getImageCount } from "./tempo";

const TOP = 104;
const BOTTOM = 184;
const TEXT_BAND = 250;
const GUTTER = 30;
const MAX_FONT_SIZE = 230;
const TEXT_GAP = 72;
const SYMBOL_SPACE = 10;
const MAX_SYMBOL_SHARE = 0.15;
const THICKNESS = 10;
const TALL_SYMBOL = 1.12;

const GRIDS: Record<
  GridSize,
  { columns: number; rows: number; rowsBeforeText: number }
> = {
  "6": { columns: 2, rows: 3, rowsBeforeText: 0 },
  "9": { columns: 3, rows: 3, rowsBeforeText: 0 },
  "12": { columns: 3, rows: 4, rowsBeforeText: 2 },
};

const getLayout = ({ gridSize, leftText, rightText }: RetrospectiveScene) => {
  const { columns, rows, rowsBeforeText } = GRIDS[gridSize];
  const hasText = Boolean(leftText.trim() || rightText.trim());
  const band = hasText ? TEXT_BAND : 0;
  const rowHeight = (VIDEO_SIZE.height - TOP - BOTTOM - band) / rows;
  const columnWidth =
    (VIDEO_SIZE.width - PAGE_MARGIN * 2 - GUTTER * (columns - 1)) / columns;

  const cells = Array.from({ length: columns * rows }, (_, index): Area => {
    const row = Math.floor(index / columns);
    return {
      x: PAGE_MARGIN + (index % columns) * (columnWidth + GUTTER),
      y:
        TOP + row * rowHeight + (row >= rowsBeforeText ? band : 0) + GUTTER / 2,
      width: columnWidth,
      height: rowHeight - GUTTER,
    };
  });
  return {
    cells,
    textCenter: TOP + rowsBeforeText * rowHeight + TEXT_BAND / 2,
  };
};

const drawText = (
  context: CanvasRenderingContext2D,
  { font, leftText, rightText }: RetrospectiveScene,
  centerY: number,
) => {
  const left = leftText.trim();
  const right = rightText.trim();
  context.font = getArtFont(font, REFERENCE_SIZE);
  const units =
    (context.measureText(left).width + context.measureText(right).width) /
    REFERENCE_SIZE;
  if (!units) return;

  const { actualBoundingBoxAscent } = context.measureText("0");
  const available =
    VIDEO_SIZE.width - PAGE_MARGIN * 2 - (left && right ? TEXT_GAP : 0);
  const fontSize = Math.min(MAX_FONT_SIZE, available / units);
  const baseline =
    centerY + (actualBoundingBoxAscent * fontSize) / REFERENCE_SIZE / 2;

  context.font = getArtFont(font, fontSize);
  context.textAlign = "left";
  context.fillText(left, PAGE_MARGIN, baseline);
  context.textAlign = "right";
  context.fillText(right, VIDEO_SIZE.width - PAGE_MARGIN, baseline);
};

export const drawGrid: ModelRenderer = (
  context,
  { scene, sequence, step, textColor, paintImage, getColor },
) => {
  const { cells, textCenter } = getLayout(scene);
  const images = getGridImages(scene.choreography, {
    sequence,
    cells: cells.length,
    images: getImageCount(scene),
    step,
  });

  context.fillStyle = textColor;
  drawText(context, scene, textCenter);

  cells.forEach((cell, index) => {
    const image = images[index];
    const height = cell.height / TALL_SYMBOL;
    const y = cell.y + (cell.height - height) / 2;
    const symbolWidth = Math.min(
      cell.width * MAX_SYMBOL_SHARE,
      height * getSymbolWidth(scene.symbol),
    );
    const advance = symbolWidth * getSymbolAdvance(scene.symbol) + SYMBOL_SPACE;

    if (image !== null) {
      paintImage(image, {
        x: cell.x + advance,
        y,
        width: cell.width - advance * 2,
        height,
      });
    }

    const color = getColor(image, index * 3 + (image ?? 0) * 2);
    const drawSide = (side: "left" | "right", x: number) =>
      drawDelimiter(
        context,
        scene.symbol,
        side,
        { x, y, width: symbolWidth, height },
        color,
        THICKNESS,
      );
    drawSide("left", cell.x);
    drawSide("right", cell.x + cell.width - symbolWidth);
  });
};
