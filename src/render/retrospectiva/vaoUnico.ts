import {
  VIDEO_SIZE,
  type RetrospectiveScene,
} from "../../constants/retrospectiva";
import { getArtFont } from "../desenho";
import { drawDelimiter, getSymbolWidth } from "./delimitadores";
import type { ImagePainter } from "./imagens";

const MARGIN = 64;
const MAX_FONT_SIZE = 210;
const COMFORTABLE_FONT_SIZE = 96;
const MAX_GAP_WIDTH = 380;
const MIN_GAP_WIDTH = 280;
const GAP_RATIO = 4 / 3;
const TEXT_SPACE = 34;
const SYMBOL_SPACE = 0.07;
const SYMBOL_THICKNESS = 0.05;
const REFERENCE_SIZE = 100;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const getLayout = (
  context: CanvasRenderingContext2D,
  { font, leftText, rightText, symbol }: RetrospectiveScene,
) => {
  context.font = getArtFont(font, REFERENCE_SIZE);
  const texts = [leftText.trim(), rightText.trim()].map((text) => ({
    text,
    width: context.measureText(text).width / REFERENCE_SIZE,
  }));
  const { actualBoundingBoxAscent } = context.measureText("0");
  const textUnits = texts.reduce((total, { width }) => total + width, 0);

  const symbolUnits = getSymbolWidth(symbol) * GAP_RATIO;
  const groupUnits = 1 + (symbolUnits + SYMBOL_SPACE) * 2;
  const textSpace = texts.filter(({ width }) => width > 0).length * TEXT_SPACE;
  const available = VIDEO_SIZE.width - MARGIN * 2 - textSpace;
  const gapWidth = clamp(
    (available - textUnits * COMFORTABLE_FONT_SIZE) / groupUnits,
    MIN_GAP_WIDTH,
    MAX_GAP_WIDTH,
  );
  const groupWidth = gapWidth * groupUnits;
  const fontSize = textUnits
    ? Math.min(MAX_FONT_SIZE, (available - groupWidth) / textUnits)
    : 0;

  return {
    texts,
    fontSize,
    gapWidth,
    symbolWidth: gapWidth * symbolUnits,
    x: (VIDEO_SIZE.width - groupWidth - textSpace - textUnits * fontSize) / 2,
    baseline:
      (VIDEO_SIZE.height +
        (actualBoundingBoxAscent * fontSize) / REFERENCE_SIZE) /
      2,
  };
};

export const drawSingleGap = (
  context: CanvasRenderingContext2D,
  scene: RetrospectiveScene,
  paintImage: ImagePainter,
) => {
  const { texts, fontSize, gapWidth, symbolWidth, x, baseline } = getLayout(
    context,
    scene,
  );
  const [left, right] = texts;
  const symbolSpace = SYMBOL_SPACE * gapWidth;
  const height = gapWidth * GAP_RATIO;
  const y = (VIDEO_SIZE.height - height) / 2;
  const thickness = SYMBOL_THICKNESS * gapWidth;

  const symbolX = x + (left.width && left.width * fontSize + TEXT_SPACE);
  const gapX = symbolX + symbolWidth + symbolSpace;
  const endSymbolX = gapX + gapWidth + symbolSpace;

  context.font = getArtFont(scene.font, fontSize);
  context.fillText(left.text, x, baseline);
  context.fillText(right.text, endSymbolX + symbolWidth + TEXT_SPACE, baseline);

  context.strokeStyle = scene.textColor;
  const drawSide = (side: "left" | "right", sideX: number) =>
    drawDelimiter(
      context,
      scene.symbol,
      side,
      { x: sideX, y, width: symbolWidth, height },
      thickness,
    );
  drawSide("left", symbolX);
  drawSide("right", endSymbolX);

  paintImage({ x: gapX, y, width: gapWidth, height });
};
