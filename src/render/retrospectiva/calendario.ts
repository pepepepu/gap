import {
  CALENDAR_COLUMNS,
  getDayLabel,
  getMonthDays,
  getMonthOffset,
  getMonthRows,
  WEEKDAYS,
} from "../../constants/calendario";
import type { RetrospectiveScene } from "../../constants/retrospectiva";
import { theme } from "../../styles/theme";
import { mixColors } from "../../utils/cor";
import { getArtFont } from "../desenho";
import type { Area, Point } from "../geometria";
import { getVideoStart } from "./amostragem";
import {
  drawDelimiter,
  getSymbolAdvance,
  getSymbolWidth,
} from "./delimitadores";
import { getContentArea, REFERENCE_SIZE, type ModelRenderer } from "./modelo";
import {
  getCalendarDays,
  getRevealStep,
  isDayVisible,
} from "./ritmoDoCalendario";

const CELL_RATIO = 4 / 3;
const CELL_SPACE = 10;
const TITLE_HEIGHT = 126;
const TITLE_SPACE = 30;
const WEEKDAY_HEIGHT = 46;
const WEEKDAY_SIZE = 28;
const DAY_SIZE = 30;
const PLATE = { width: 52, height: 42 };
const PLATE_PADDING = 12;
const MAX_TITLE_SIZE = 104;
const TITLE_GAP_RATIO = 3 / 4;
const TEXT_SPACE = 28;
const SYMBOL_SPACE = 8;
const SYMBOL_THICKNESS = 9;
const SOFT_INK = 0.42;
const FOCUS_SHARE = 0.9;
const NUMBER_FONT = theme.fonts.body;

const snapArea = ({ x, y, width, height }: Area): Area => {
  const left = Math.round(x);
  const top = Math.round(y);
  return {
    x: left,
    y: top,
    width: Math.round(x + width) - left,
    height: Math.round(y + height) - top,
  };
};

export const getCalendarLayout = (scene: RetrospectiveScene) => {
  const { calendarMonth } = scene;
  const page = getContentArea(scene);
  const rows = getMonthRows(calendarMonth);
  const header = TITLE_HEIGHT + TITLE_SPACE + WEEKDAY_HEIGHT;
  const width =
    (page.width - CELL_SPACE * (CALENDAR_COLUMNS - 1)) / CALENDAR_COLUMNS;
  const height = Math.min(
    width * CELL_RATIO,
    (page.height - header - CELL_SPACE * (rows - 1)) / rows,
  );
  const total = header + height * rows + CELL_SPACE * (rows - 1);
  const top = page.y + (page.height - total) / 2;
  const getColumn = (column: number) => page.x + column * (width + CELL_SPACE);
  const offset = getMonthOffset(calendarMonth);

  const cells = Array.from(
    { length: getMonthDays(calendarMonth) },
    (_, index): Area => {
      const position = index + offset;
      const row = Math.floor(position / CALENDAR_COLUMNS);
      return snapArea({
        x: getColumn(position % CALENDAR_COLUMNS),
        y: top + header + row * (height + CELL_SPACE),
        width,
        height,
      });
    },
  );
  return {
    cells,
    title: { x: page.x, y: top, width: page.width, height: TITLE_HEIGHT },
    weekdays: WEEKDAYS.map((_, column): Area => ({
      x: getColumn(column),
      y: top + TITLE_HEIGHT + TITLE_SPACE,
      width,
      height: WEEKDAY_HEIGHT,
    })),
  };
};

export const findDayAt = (scene: RetrospectiveScene, { x, y }: Point) => {
  const index = getCalendarLayout(scene).cells.findIndex(
    (cell) =>
      x >= cell.x &&
      x <= cell.x + cell.width &&
      y >= cell.y &&
      y <= cell.y + cell.height,
  );
  return index >= 0 ? index + 1 : null;
};

const fillArea = (
  context: CanvasRenderingContext2D,
  color: string,
  { x, y, width, height }: Area,
) => {
  context.fillStyle = color;
  context.fillRect(x, y, width, height);
};

const drawNumber = (
  context: CanvasRenderingContext2D,
  text: string,
  { x, y }: Point,
  color: string,
  plate: string | null,
  scale = 1,
) => {
  context.font = `400 ${DAY_SIZE * scale}px ${NUMBER_FONT}`;
  context.textAlign = "left";
  if (plate) {
    fillArea(context, plate, {
      x,
      y,
      width: PLATE.width * scale,
      height: PLATE.height * scale,
    });
  }
  const { width } = context.measureText(text);
  context.fillStyle = color;
  context.fillText(
    text,
    x + (PLATE.width * scale - width) / 2,
    y + PLATE.height * scale * 0.75,
  );
};

const getTitleLayout = (
  context: CanvasRenderingContext2D,
  { leftText, rightText, symbol, font }: RetrospectiveScene,
  area: Area,
  padding: number,
) => {
  const height = area.height / 1.12;
  const gapWidth = height * TITLE_GAP_RATIO;
  const symbolWidth = height * getSymbolWidth(symbol);
  const advance =
    symbol === "nenhum"
      ? 0
      : symbolWidth * getSymbolAdvance(symbol) + SYMBOL_SPACE;
  context.font = getArtFont(font, REFERENCE_SIZE);
  const texts = [leftText.trim(), rightText.trim()];
  const [left, right] = texts.map(
    (text) => context.measureText(text).width / REFERENCE_SIZE,
  );
  const spaces = texts.filter(Boolean).length * TEXT_SPACE;
  const group = gapWidth + advance * 2;
  const free = area.width - padding * 2 - group - spaces;
  const fontSize = Math.min(
    MAX_TITLE_SIZE,
    free / Math.max(left + right, 0.01),
  );
  const width = group + spaces + (left + right) * fontSize;
  const x = area.x + (area.width - width) / 2;
  const symbolX = x + (left ? left * fontSize + TEXT_SPACE : 0);
  const gapX = symbolX + advance;
  const endX = gapX + gapWidth + advance;
  return {
    texts,
    fontSize,
    width,
    x,
    symbolX,
    symbolWidth,
    endX,
    rightX: endX + TEXT_SPACE,
    gap: {
      x: gapX,
      y: area.y + (area.height - height) / 2,
      width: gapWidth,
      height,
    },
  };
};

export const drawCalendar: ModelRenderer = (
  context,
  {
    scene,
    sequence,
    step,
    steps,
    stepDuration,
    paper,
    textColor,
    plate,
    paintImage,
    getColor,
  },
) => {
  const layout = getCalendarLayout(scene);
  const days = getCalendarDays(scene);
  const base = plate ?? paper;
  const softColor = mixColors(textColor, base, SOFT_INK);
  const getStart = (position: number) =>
    getVideoStart(getRevealStep(scene, position) * stepDuration);

  const highlight = sequence[step];
  const position = days.findIndex(({ image }) => image === highlight);
  const isShown =
    position >= 0 &&
    isDayVisible(scene, position, { step, steps, stepDuration });
  const title = getTitleLayout(
    context,
    scene,
    layout.title,
    plate ? PLATE_PADDING : 0,
  );
  if (plate) {
    fillArea(context, plate, {
      x: title.x - PLATE_PADDING,
      y: layout.title.y - PLATE_PADDING,
      width: title.width + PLATE_PADDING * 2,
      height: layout.title.height + PLATE_PADDING * 2,
    });
    const [first] = layout.weekdays;
    fillArea(context, plate, { ...layout.title, y: first.y, height: 40 });
  }

  context.font = getArtFont(scene.font, title.fontSize);
  context.textAlign = "left";
  context.fillStyle = textColor;
  const { actualBoundingBoxAscent } = context.measureText("0");
  const baseline =
    layout.title.y + (layout.title.height + actualBoundingBoxAscent) / 2;
  const [leftText, rightText] = title.texts;
  if (leftText) context.fillText(leftText, title.x, baseline);
  if (rightText) context.fillText(rightText, title.rightX, baseline);

  const symbolColor = getColor(isShown ? highlight : null, step);
  if (isShown) paintImage(highlight, title.gap, getStart(position));
  else fillArea(context, symbolColor, title.gap);
  const drawSide = (side: "left" | "right", x: number) =>
    drawDelimiter(
      context,
      scene.symbol,
      side,
      { ...title.gap, x, width: title.symbolWidth },
      symbolColor,
      SYMBOL_THICKNESS,
    );
  drawSide("left", title.symbolX);
  drawSide("right", title.endX - title.symbolWidth);

  context.font = `400 ${WEEKDAY_SIZE}px ${NUMBER_FONT}`;
  context.fillStyle = textColor;
  WEEKDAYS.forEach((weekday, column) => {
    const { x, y } = layout.weekdays[column];
    const { width } = context.measureText(weekday);
    context.fillText(weekday, x + (PLATE.width - width) / 2, y + 28);
  });

  layout.cells.forEach((cell, index) => {
    const order = days.findIndex(({ day }) => day === index + 1);
    const isFilled =
      order >= 0 && isDayVisible(scene, order, { step, steps, stepDuration });
    if (isFilled) paintImage(days[order].image, cell, getStart(order));
    drawNumber(
      context,
      getDayLabel(index + 1),
      cell,
      isFilled ? textColor : softColor,
      isFilled ? base : plate,
    );
  });
};

export const drawFocusedDay: ModelRenderer = (
  context,
  { scene, sequence, step, paper, textColor, plate, paintImage },
) => {
  const page = getContentArea(scene);
  const [cell] = getCalendarLayout(scene).cells;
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
  paintImage(image, area);
  const day = scene.photos[image]?.day ?? null;
  if (day === null) return;
  drawNumber(
    context,
    getDayLabel(day),
    area,
    textColor,
    plate ?? paper,
    scale / 2,
  );
};
