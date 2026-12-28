import type {
  GapRatio,
  RetrospectiveScene,
} from "../../constants/retrospectiva";
import { getArtFont } from "../desenho";
import {
  drawDelimiter,
  getSymbolAdvance,
  getSymbolWidth,
} from "./delimitadores";
import {
  clamp,
  getContentArea,
  REFERENCE_SIZE,
  type ModelRenderer,
} from "./modelo";

const MAX_FONT_SIZE = 230;
const COMFORTABLE_FONT_SIZE = 110;
const MIN_SIZE_FACTOR = 0.62;
const TEXT_SPACE = 30;
const LINE_HEIGHT = 1.1;
const MAX_LINE_LENGTH = 14;
const PLATE_PADDING = 14;
const SYMBOL_SPACE = 0.035;
const SYMBOL_THICKNESS = 0.045;

const RATIOS: Record<GapRatio, { width: number; ratio: number }> = {
  compacto: { width: 250, ratio: 4 / 3 },
  quadrado: { width: 460, ratio: 1 },
  retrato: { width: 430, ratio: 4 / 3 },
};

const splitText = (text: string) => {
  const trimmed = text.trim();
  if (trimmed.length <= MAX_LINE_LENGTH) return [trimmed];

  const words = trimmed.split(/\s+/);
  return words.slice(1).reduce(
    (best, _, index) => {
      const lines = [
        words.slice(0, index + 1).join(" "),
        words.slice(index + 1).join(" "),
      ];
      const getLength = (candidate: string[]) =>
        Math.max(...candidate.map(({ length }) => length));
      return getLength(lines) < getLength(best) ? lines : best;
    },
    [trimmed],
  );
};

const getLayout = (
  context: CanvasRenderingContext2D,
  scene: RetrospectiveScene,
  margin: number,
) => {
  const { font, gapRatio, leftText, rightText, symbol } = scene;
  const page = getContentArea(scene);
  context.font = getArtFont(font, REFERENCE_SIZE);
  const texts = [leftText, rightText].map((text) => {
    const lines = splitText(text);
    const widths = lines.map((line) => context.measureText(line).width);
    return { lines, width: Math.max(...widths) / REFERENCE_SIZE };
  });
  const { actualBoundingBoxAscent } = context.measureText("0");
  const textUnits = texts.reduce((total, { width }) => total + width, 0);
  const textSpace = texts.filter(({ width }) => width > 0).length * TEXT_SPACE;

  const { width: maxWidth, ratio } = RATIOS[gapRatio];
  const symbolUnits = getSymbolWidth(symbol) * ratio;
  const symbolSpace = symbol === "nenhum" ? 0 : SYMBOL_SPACE;
  const advanceUnits = symbolUnits * getSymbolAdvance(symbol) + symbolSpace;
  const groupUnits = 1 + advanceUnits * 2;
  const available = page.width - margin * 2 - textSpace;
  const gapWidth = clamp(
    (available - textUnits * COMFORTABLE_FONT_SIZE) / groupUnits,
    maxWidth * MIN_SIZE_FACTOR,
    maxWidth,
  );
  const groupWidth = gapWidth * groupUnits;
  const fontSize = textUnits
    ? Math.min(MAX_FONT_SIZE, (available - groupWidth) / textUnits)
    : 0;

  return {
    texts,
    fontSize,
    gapWidth,
    gapHeight: gapWidth * ratio,
    symbolWidth: gapWidth * symbolUnits,
    advance: gapWidth * advanceUnits,
    x:
      page.x + (page.width - groupWidth - textSpace - textUnits * fontSize) / 2,
    centerY: page.y + page.height / 2,
    ascent: (actualBoundingBoxAscent * fontSize) / REFERENCE_SIZE,
  };
};

const drawSideText = (
  context: CanvasRenderingContext2D,
  lines: string[],
  { x, width, centerY }: { x: number; width: number; centerY: number },
  { fontSize, ascent }: { fontSize: number; ascent: number },
  align: "left" | "right",
  textColor: string,
  plate: string | null,
) => {
  if (!width) return;

  const lineHeight = fontSize * LINE_HEIGHT;
  const height = ascent + lineHeight * (lines.length - 1);
  const top = centerY - height / 2;
  if (plate) {
    const padding = Math.max(PLATE_PADDING, fontSize * 0.32);
    context.fillStyle = plate;
    context.fillRect(
      x - PLATE_PADDING,
      top - padding,
      width + PLATE_PADDING * 2,
      height + padding * 2,
    );
  }
  context.fillStyle = textColor;
  context.textAlign = align;
  lines.forEach((line, index) =>
    context.fillText(
      line,
      align === "left" ? x : x + width,
      top + ascent + index * lineHeight,
    ),
  );
};

export const drawSingleGap: ModelRenderer = (
  context,
  {
    scene,
    sequence,
    cut,
    step,
    stepDuration,
    textColor,
    plate,
    paintImage,
    getColor,
  },
) => {
  const layout = getLayout(context, scene, plate ? PLATE_PADDING : 0);
  const { fontSize, gapWidth, gapHeight, symbolWidth, advance, x, centerY } =
    layout;
  const [left, right] = layout.texts;
  const image = sequence[step];
  const y = centerY - gapHeight / 2;

  const symbolX = x + (left.width && left.width * fontSize + TEXT_SPACE);
  const gapX = symbolX + advance;
  const endX = gapX + gapWidth + advance;

  context.font = getArtFont(scene.font, fontSize);
  drawSideText(
    context,
    left.lines,
    { x, width: left.width * fontSize, centerY },
    layout,
    "right",
    textColor,
    plate,
  );
  drawSideText(
    context,
    right.lines,
    { x: endX + TEXT_SPACE, width: right.width * fontSize, centerY },
    layout,
    "left",
    textColor,
    plate,
  );
  paintImage(
    image,
    { x: gapX, y, width: gapWidth, height: gapHeight },
    cut * stepDuration,
  );

  const drawSide = (side: "left" | "right", sideX: number) =>
    drawDelimiter(
      context,
      scene.symbol,
      side,
      { x: sideX, y, width: symbolWidth, height: gapHeight },
      getColor(image, cut),
      SYMBOL_THICKNESS * Math.max(gapWidth, 300),
    );
  drawSide("left", symbolX);
  drawSide("right", endX - symbolWidth);
};
