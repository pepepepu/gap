import { SEPARATOR_CHARS, type Composition } from "../constants/composicao";
import { getWords } from "../utils/composicao";
import type { Area } from "./geometria";

const PADDING = 24;
const COLUMN_GAP = 0.4;
const ROW_GAP = 0.2;
const SEPARATOR_GAP = 4;

interface TextPart {
  type: "text";
  text: string;
  width: number;
}

interface CutoutPart {
  type: "cutout";
  index: number;
  width: number;
}

interface Item {
  parts: (TextPart | CutoutPart)[];
  width: number;
  height: number;
}

interface Line {
  items: Item[];
  width: number;
  height: number;
}

export interface PlacedText {
  text: string;
  x: number;
  y: number;
}

export interface PlacedCutout {
  index: number;
  x: number;
  y: number;
}

export interface TextLayout {
  texts: PlacedText[];
  cutouts: PlacedCutout[];
}

const createItems = (
  context: CanvasRenderingContext2D,
  composition: Composition,
  hasImage: boolean,
): Item[] => {
  const { text, separator, textSize, size, quantity } = composition;
  const [prefix, suffix] = SEPARATOR_CHARS[separator];
  const words = getWords(text);

  const createTextPart = (value: string): TextPart => ({
    type: "text",
    text: value,
    width: context.measureText(value).width,
  });

  return words.flatMap((word, index) => {
    const wordPart = createTextPart(word);
    const wordItem: Item = {
      parts: [wordPart],
      width: wordPart.width,
      height: textSize,
    };
    if (index === words.length - 1) return [wordItem];

    const hasCutout = hasImage && index < quantity;
    const parts: Item["parts"] = [];
    if (prefix) parts.push(createTextPart(prefix));
    if (hasCutout) parts.push({ type: "cutout", index, width: size });
    if (suffix) parts.push(createTextPart(suffix));

    const gaps = Math.max(0, parts.length - 1) * SEPARATOR_GAP;
    const separatorItem: Item = {
      parts,
      width: parts.reduce((total, part) => total + part.width, gaps),
      height: Math.max(prefix ? textSize : 0, hasCutout ? size : 0),
    };

    return [wordItem, separatorItem];
  });
};

const breakLines = (items: Item[], maxWidth: number, gap: number): Line[] => {
  const lines: Line[] = [];

  items.forEach((item) => {
    const line = lines.at(-1);
    if (line && line.width + gap + item.width <= maxWidth) {
      line.items.push(item);
      line.width += gap + item.width;
      line.height = Math.max(line.height, item.height);
      return;
    }
    lines.push({ items: [item], width: item.width, height: item.height });
  });

  return lines;
};

export const layoutText = (
  context: CanvasRenderingContext2D,
  composition: Composition,
  hasImage: boolean,
  area: Area,
): TextLayout => {
  const { textSize, size } = composition;
  const columnGap = textSize * COLUMN_GAP;
  const rowGap = textSize * ROW_GAP;

  const items = createItems(context, composition, hasImage);
  const maxWidth = Math.max(
    area.width - PADDING * 2,
    ...items.map((item) => item.width),
  );
  const lines = breakLines(items, maxWidth, columnGap);
  const height = lines.reduce(
    (total, line) => total + line.height,
    (lines.length - 1) * rowGap,
  );

  const metrics = context.measureText("x");
  const baselineOffset =
    (metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2;

  const layout: TextLayout = { texts: [], cutouts: [] };
  let y = area.y + (area.height - height) / 2;

  lines.forEach((line) => {
    const centerY = y + line.height / 2;
    let x = area.x + (area.width - line.width) / 2;

    line.items.forEach((item) => {
      let partX = x;
      item.parts.forEach((part) => {
        if (part.type === "text") {
          layout.texts.push({
            text: part.text,
            x: partX,
            y: centerY + baselineOffset,
          });
        } else {
          layout.cutouts.push({
            index: part.index,
            x: partX,
            y: centerY - size / 2,
          });
        }
        partX += part.width + SEPARATOR_GAP;
      });
      x += item.width + columnGap;
    });

    y += line.height + rowGap;
  });

  return layout;
};
