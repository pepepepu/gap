import {
  VIDEO_SIZE,
  type GapRatio,
  type RetrospectiveScene,
} from "../../constants/retrospectiva";
import { getArtFont } from "../desenho";
import {
  drawDelimiter,
  getSymbolAdvance,
  getSymbolWidth,
} from "./delimitadores";
import {
  clamp,
  PAGE_MARGIN,
  REFERENCE_SIZE,
  type ModelRenderer,
} from "./modelo";

const MAX_FONT_SIZE = 230;
const COMFORTABLE_FONT_SIZE = 110;
const MIN_SIZE_FACTOR = 0.62;
const TEXT_SPACE = 30;
const SYMBOL_SPACE = 0.035;
const SYMBOL_THICKNESS = 0.045;

const RATIOS: Record<GapRatio, { width: number; ratio: number }> = {
  compacto: { width: 250, ratio: 4 / 3 },
  quadrado: { width: 460, ratio: 1 },
  retrato: { width: 430, ratio: 4 / 3 },
};

const getLayout = (
  context: CanvasRenderingContext2D,
  { font, gapRatio, leftText, rightText, symbol }: RetrospectiveScene,
) => {
  context.font = getArtFont(font, REFERENCE_SIZE);
  const texts = [leftText.trim(), rightText.trim()].map((text) => ({
    text,
    width: context.measureText(text).width / REFERENCE_SIZE,
  }));
  const { actualBoundingBoxAscent } = context.measureText("0");
  const textUnits = texts.reduce((total, { width }) => total + width, 0);
  const textSpace = texts.filter(({ width }) => width > 0).length * TEXT_SPACE;

  const { width: maxWidth, ratio } = RATIOS[gapRatio];
  const symbolUnits = getSymbolWidth(symbol) * ratio;
  const advanceUnits = symbolUnits * getSymbolAdvance(symbol) + SYMBOL_SPACE;
  const groupUnits = 1 + advanceUnits * 2;
  const available = VIDEO_SIZE.width - PAGE_MARGIN * 2 - textSpace;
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
    x: (VIDEO_SIZE.width - groupWidth - textSpace - textUnits * fontSize) / 2,
    baseline:
      (VIDEO_SIZE.height +
        (actualBoundingBoxAscent * fontSize) / REFERENCE_SIZE) /
      2,
  };
};

export const drawSingleGap: ModelRenderer = (
  context,
  { scene, sequence, step, textColor, paintImage, getColor },
) => {
  const layout = getLayout(context, scene);
  const { fontSize, gapWidth, gapHeight, symbolWidth, advance, x } = layout;
  const [left, right] = layout.texts;
  const image = sequence[step];
  const y = (VIDEO_SIZE.height - gapHeight) / 2;

  const symbolX = x + (left.width && left.width * fontSize + TEXT_SPACE);
  const gapX = symbolX + advance;
  const endX = gapX + gapWidth + advance;

  context.font = getArtFont(scene.font, fontSize);
  context.fillStyle = textColor;
  context.fillText(left.text, x, layout.baseline);
  context.fillText(right.text, endX + TEXT_SPACE, layout.baseline);
  paintImage(image, { x: gapX, y, width: gapWidth, height: gapHeight });

  const drawSide = (side: "left" | "right", sideX: number) =>
    drawDelimiter(
      context,
      scene.symbol,
      side,
      { x: sideX, y, width: symbolWidth, height: gapHeight },
      getColor(image, step),
      SYMBOL_THICKNESS * Math.max(gapWidth, 300),
    );
  drawSide("left", symbolX);
  drawSide("right", endX - symbolWidth);
};
