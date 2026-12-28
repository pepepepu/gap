import type {
  GridSize,
  RetrospectiveScene,
} from "../../constants/retrospectiva";
import type { Area } from "../geometria";
import { getGridImages } from "./coreografia";
import {
  drawDelimiter,
  getSymbolAdvance,
  getSymbolWidth,
} from "./delimitadores";
import type { ImagePainter } from "./imagens";
import { getContentArea, type ModelRenderer } from "./modelo";
import { drawJustifiedText } from "./textoJustificado";

const TEXT_BAND = 226;
const TEXT_MARGIN = 14;
const PLATE_PADDING = 18;
const GUTTER = 26;
const SYMBOL_SPACE = 10;
const MAX_SYMBOL_SHARE = 0.15;
const THICKNESS = 10;
const TALL_SYMBOL = 1.12;
const EMPTY_GAP_OPACITY = 0.1;
const FOCUS_SHARE = 0.9;

const GRIDS: Record<
  GridSize,
  { columns: number; rows: number; rowsBeforeText: number }
> = {
  "6": { columns: 2, rows: 3, rowsBeforeText: 0 },
  "9": { columns: 3, rows: 3, rowsBeforeText: 0 },
  "12": { columns: 3, rows: 4, rowsBeforeText: 2 },
};

const getLayout = (scene: RetrospectiveScene) => {
  const { columns, rows, rowsBeforeText } = GRIDS[scene.gridSize];
  const page = getContentArea(scene);
  const text = `${scene.leftText} ${scene.rightText}`.trim();
  const band = text ? TEXT_BAND : 0;
  const rowHeight = (page.height - band) / rows;
  const columnWidth = (page.width - GUTTER * (columns - 1)) / columns;

  const cells = Array.from({ length: columns * rows }, (_, index): Area => {
    const row = Math.floor(index / columns);
    return {
      x: page.x + (index % columns) * (columnWidth + GUTTER),
      y:
        page.y +
        row * rowHeight +
        (row >= rowsBeforeText ? band : 0) +
        GUTTER / 2,
      width: columnWidth,
      height: rowHeight - GUTTER,
    };
  });
  const textArea: Area = {
    x: page.x,
    y: page.y + rowsBeforeText * rowHeight + TEXT_MARGIN,
    width: page.width,
    height: TEXT_BAND - TEXT_MARGIN * 2,
  };
  return { cells, text, textArea };
};

const drawText = (
  context: CanvasRenderingContext2D,
  text: string,
  { font }: RetrospectiveScene,
  area: Area,
  textColor: string,
  plate: string | null,
) => {
  const padding = plate ? PLATE_PADDING : 0;
  if (plate) {
    context.fillStyle = plate;
    context.fillRect(area.x, area.y, area.width, area.height);
  }
  context.fillStyle = textColor;
  drawJustifiedText(context, text, font, {
    x: area.x + padding,
    y: area.y + padding,
    width: area.width - padding * 2,
    height: area.height - padding * 2,
  });
};

const drawCell = (
  context: CanvasRenderingContext2D,
  { symbol }: RetrospectiveScene,
  cell: Area,
  image: number | null,
  color: string,
  paintImage: ImagePainter,
  scale = 1,
) => {
  if (symbol === "nenhum") {
    if (image !== null) paintImage(image, cell);
    return;
  }

  const height = cell.height / TALL_SYMBOL;
  const y = cell.y + (cell.height - height) / 2;
  const symbolWidth = Math.min(
    cell.width * MAX_SYMBOL_SHARE,
    height * getSymbolWidth(symbol),
  );
  const advance = symbolWidth * getSymbolAdvance(symbol) + SYMBOL_SPACE * scale;

  if (image !== null) {
    paintImage(image, {
      x: cell.x + advance,
      y,
      width: cell.width - advance * 2,
      height,
    });
  }

  const drawSide = (side: "left" | "right", x: number) =>
    drawDelimiter(
      context,
      symbol,
      side,
      { x, y, width: symbolWidth, height },
      color,
      THICKNESS * scale,
    );
  drawSide("left", cell.x);
  drawSide("right", cell.x + cell.width - symbolWidth);
};

export const drawGrid: ModelRenderer = (
  context,
  { scene, sequence, step, steps, textColor, plate, paintImage, getColor },
) => {
  const { cells, text, textArea } = getLayout(scene);
  const images = getGridImages(scene.choreography, {
    sequence,
    cells: cells.length,
    step,
    steps,
  });

  if (text) drawText(context, text, scene, textArea, textColor, plate);

  cells.forEach((cell, index) => {
    const image = images[index];
    if (scene.symbol === "nenhum" && image === null) {
      context.globalAlpha = EMPTY_GAP_OPACITY;
      context.fillStyle = getColor(null, index);
      context.fillRect(cell.x, cell.y, cell.width, cell.height);
      context.globalAlpha = 1;
      return;
    }
    const color = getColor(image, index * 3 + (image ?? 0) * 2);
    drawCell(context, scene, cell, image, color, paintImage);
  });
};

export const drawFocusedCell: ModelRenderer = (
  context,
  { scene, sequence, step, paintImage, getColor },
) => {
  const page = getContentArea(scene);
  const [cell] = getLayout(scene).cells;
  const scale = Math.min(
    (page.width * FOCUS_SHARE) / cell.width,
    (page.height * FOCUS_SHARE) / cell.height,
  );
  const width = cell.width * scale;
  const height = cell.height * scale;
  const area = {
    x: page.x + (page.width - width) / 2,
    y: page.y + (page.height - height) / 2,
    width,
    height,
  };
  const image = sequence[step];
  drawCell(context, scene, area, image, getColor(image, 0), paintImage, scale);
};
