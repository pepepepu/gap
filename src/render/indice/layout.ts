import {
  getPrefix,
  INDEX_SIZES,
  type IndexFormat,
  type IndexScene,
} from "../../constants/indice";
import { STORY_MARGINS } from "../../constants/retrospectiva";
import type { Area } from "../geometria";
import {
  getSymbolAdvance,
  getSymbolWidth,
} from "../retrospectiva/delimitadores";
import { clamp } from "../retrospectiva/modelo";

export interface IndexMeasurer {
  getWidth: (text: string) => number;
  capHeight: number;
}

export interface IndexLine {
  text: string;
  size: number;
  baseline: number;
}

export interface IndexRow {
  prefix: string;
  gap: Area;
  symbols: { left: Area; right: Area };
  lines: IndexLine[];
  baseline: number;
}

export interface IndexLayout {
  fontSize: number;
  thickness: number;
  prefixX: number;
  textX: number;
  rows: IndexRow[];
}

const PAGE_MARGINS: Record<
  IndexFormat,
  { top: number; bottom: number; side: number }
> = {
  "9:16": { ...STORY_MARGINS, side: STORY_MARGINS.side + 4 },
  "4:5": { top: 88, bottom: 88, side: 84 },
};

export const TITLE_SIZE = 44;
const TITLE_SPACE = 52;
const CAPTION_OFFSET = 16;
const CAPTION_SPACE = 64;

const MAX_FONT_SIZE = 180;
const MIN_SCALE = 0.72;
const COMFORTABLE_TEXT = 3;
const COLUMN_SPACE = 0.45;
const SYMBOL_SPACE = 0.09;
const SYMBOL_HEIGHT = 1.12;
const SYMBOL_THICKNESS = 0.07;
const ROW_SPACE = 1.16;
const MAX_ROW_SPACE = 1.7;
const TEXT_LINE_HEIGHT = 1.08;
const TEXT_HEIGHT_SHARE = 0.88;
const MIN_WRAP_GAIN = 1.15;

const GAP_SHARES = [
  { maxItems: 2, share: 2 },
  { maxItems: 3, share: 1.8 },
  { maxItems: 4, share: 1.5 },
  { maxItems: 8, share: 1.3 },
  { maxItems: Infinity, share: 1.2 },
];

export const getTitle = ({ hasTitle, title }: IndexScene) =>
  hasTitle ? title.trim() : "";

export const getPageFrame = (scene: IndexScene) => {
  const { width, height } = INDEX_SIZES[scene.format];
  const { top, bottom, side } = PAGE_MARGINS[scene.format];
  const titleSpace = getTitle(scene) ? TITLE_SIZE + TITLE_SPACE : 0;
  const captionSpace = scene.hasCaption ? CAPTION_SPACE : 0;
  const list: Area = {
    x: side,
    y: top + titleSpace,
    width: width - side * 2,
    height: height - top - bottom - titleSpace - captionSpace,
  };
  return { list, top, captionBaseline: height - bottom - CAPTION_OFFSET };
};

export const getGapShare = (count: number) =>
  (GAP_SHARES.find(({ maxItems }) => count <= maxItems) ?? GAP_SHARES[4]).share;

const getSplits = (text: string) => {
  const words = text.split(/\s+/);
  return words
    .slice(1)
    .map((_, index) => [
      words.slice(0, index + 1).join(" "),
      words.slice(index + 1).join(" "),
    ]);
};

export const fitText = (
  text: string,
  fontSize: number,
  width: number,
  height: number,
  { getWidth }: IndexMeasurer,
): { lines: string[]; size: number } => {
  const getSize = (lines: string[]) =>
    Math.min(
      fontSize,
      width / Math.max(...lines.map(getWidth)),
      lines.length > 1 ? height / (lines.length * TEXT_LINE_HEIGHT) : Infinity,
    );
  const single = { lines: [text], size: getSize([text]) };
  if (single.size === fontSize) return single;

  const wrapped = getSplits(text)
    .map((lines) => ({ lines, size: getSize(lines) }))
    .reduce((best, option) => (option.size > best.size ? option : best), {
      lines: single.lines,
      size: 0,
    });
  return wrapped.size > single.size * MIN_WRAP_GAIN ? wrapped : single;
};

export const getIndexLayout = (
  scene: IndexScene,
  measurer: IndexMeasurer,
): IndexLayout => {
  const { items, symbol, prefix } = scene;
  const { getWidth, capHeight } = measurer;
  const { list } = getPageFrame(scene);
  const count = items.length;
  const texts = items.map(({ text }) => text.trim().replace(/\s+/g, " "));
  const prefixes = items.map((_, index) => getPrefix(prefix, index));

  const gapShare = getGapShare(count);
  const symbolShare = getSymbolWidth(symbol);
  const advanceShare =
    symbol === "nenhum"
      ? 0
      : symbolShare * getSymbolAdvance(symbol) + SYMBOL_SPACE;
  const prefixUnits = Math.max(...prefixes.map(getWidth));
  const textUnits = Math.max(...texts.map(getWidth));
  const gapStart =
    (prefixUnits ? prefixUnits + COLUMN_SPACE : 0) + gapShare * advanceShare;
  const textStart =
    gapStart + gapShare * (1 + advanceShare) + (textUnits ? COLUMN_SPACE : 0);

  const maxPitch = list.height / count;
  const freeSize = Math.min(
    MAX_FONT_SIZE,
    maxPitch / (gapShare * SYMBOL_HEIGHT * ROW_SPACE),
    list.width / (textStart + Math.min(textUnits, COMFORTABLE_TEXT)),
  );
  const fontSize = clamp(
    list.width / (textStart + textUnits),
    freeSize * MIN_SCALE,
    freeSize,
  );

  const side = Math.floor(gapShare * fontSize);
  const pitch = Math.min(maxPitch, side * SYMBOL_HEIGHT * MAX_ROW_SPACE);
  const textWidth = list.width - textStart * fontSize;
  const fitted = texts.map((text) =>
    text
      ? fitText(text, fontSize, textWidth, pitch * TEXT_HEIGHT_SHARE, measurer)
      : { lines: [], size: fontSize },
  );
  const usedText = Math.max(
    ...fitted.map(({ lines, size }) =>
      Math.max(0, ...lines.map((line) => getWidth(line) * size)),
    ),
  );
  const x =
    list.x + Math.max(0, (list.width - textStart * fontSize - usedText) / 2);
  const firstCenter = list.y + (list.height - pitch * count) / 2 + pitch / 2;
  const gapX = Math.round(x + gapStart * fontSize);
  const symbolWidth = side * symbolShare;
  const advance = side * advanceShare;

  const rows = fitted.map(({ lines, size }, index): IndexRow => {
    const centerY = firstCenter + index * pitch;
    const gapY = Math.round(centerY - side / 2);
    const symbolArea = { y: gapY, width: symbolWidth, height: side };
    const lineHeight = size * TEXT_LINE_HEIGHT;
    const firstBaseline =
      centerY + (capHeight * size) / 2 - ((lines.length - 1) * lineHeight) / 2;
    return {
      prefix: prefixes[index],
      gap: { x: gapX, y: gapY, width: side, height: side },
      symbols: {
        left: { ...symbolArea, x: gapX - advance },
        right: { ...symbolArea, x: gapX + side + advance - symbolWidth },
      },
      lines: lines.map((text, line) => ({
        text,
        size,
        baseline: firstBaseline + line * lineHeight,
      })),
      baseline: centerY + (capHeight * fontSize) / 2,
    };
  });

  return {
    fontSize,
    thickness: fontSize * SYMBOL_THICKNESS,
    prefixX: x,
    textX: x + textStart * fontSize,
    rows,
  };
};
