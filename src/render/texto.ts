import {
  SEPARATOR_CHARS,
  TEXT_SIZE_RANGE,
  type Composition,
} from "../constants/composicao";
import { getWords } from "../utils/composicao";
import { getFinishMargin } from "./acabamento";
import type { Area } from "./geometria";

const PADDING = 24;
const COLUMN_GAP = 0.4;
const ROW_GAP = 0.2;
const SEPARATOR_GAP = 4;
const FIT_STEPS = 12;

export type TextMeasurer = (text: string) => number;

interface TextPart {
  type: "text";
  text: string;
}

interface CutoutPart {
  type: "cutout";
  index: number;
}

interface Item {
  parts: (TextPart | CutoutPart)[];
}

interface MeasuredItem extends Item {
  width: number;
  height: number;
}

interface Line {
  items: MeasuredItem[];
  width: number;
  height: number;
}

interface Sizes {
  font: number;
  cutout: number;
  margin: number;
}

interface TextBlock {
  lines: Line[];
  width: number;
  height: number;
}

export interface PlacedText {
  text: string;
  x: number;
  centerY: number;
}

export interface PlacedCutout {
  index: number;
  x: number;
  y: number;
}

export interface TextLayout {
  fontSize: number;
  cutoutSize: number;
  texts: PlacedText[];
  cutouts: PlacedCutout[];
}

const createItems = (composition: Composition, hasImage: boolean): Item[] => {
  const { text, separator, quantity } = composition;
  const [prefix, suffix] = SEPARATOR_CHARS[separator];
  const words = getWords(text);

  return words.flatMap((word, index): Item[] => {
    const wordItem: Item = { parts: [{ type: "text", text: word }] };
    if (index === words.length - 1) return [wordItem];

    const parts: Item["parts"] = [];
    if (prefix) parts.push({ type: "text", text: prefix });
    if (hasImage && index < quantity) parts.push({ type: "cutout", index });
    if (suffix) parts.push({ type: "text", text: suffix });

    return parts.length > 0 ? [wordItem, { parts }] : [wordItem];
  });
};

const getPartWidth = (
  part: TextPart | CutoutPart,
  sizes: Sizes,
  measure: TextMeasurer,
) =>
  part.type === "text"
    ? measure(part.text) * sizes.font
    : sizes.cutout + sizes.margin * 2;

const measureItem = (
  { parts }: Item,
  sizes: Sizes,
  measure: TextMeasurer,
): MeasuredItem => ({
  parts,
  width: parts.reduce(
    (total, part) => total + getPartWidth(part, sizes, measure),
    (parts.length - 1) * SEPARATOR_GAP,
  ),
  height: Math.max(
    ...parts.map(({ type }) =>
      type === "text" ? sizes.font : sizes.cutout + sizes.margin * 2,
    ),
  ),
});

const splitItem = (
  item: Item,
  sizes: Sizes,
  maxWidth: number,
  measure: TextMeasurer,
): Item[] => {
  const [part] = item.parts;
  if (item.parts.length > 1 || part.type !== "text") return [item];
  if (measure(part.text) * sizes.font <= maxWidth) return [item];

  const pieces: string[] = [];
  for (const character of part.text) {
    const candidate = `${pieces.at(-1) ?? ""}${character}`;
    if (pieces.length > 0 && measure(candidate) * sizes.font <= maxWidth) {
      pieces[pieces.length - 1] = candidate;
    } else {
      pieces.push(character);
    }
  }
  return pieces.map((text) => ({ parts: [{ type: "text", text }] }));
};

const createBlock = (
  items: Item[],
  sizes: Sizes,
  maxWidth: number,
  measure: TextMeasurer,
): TextBlock => {
  const columnGap = sizes.font * COLUMN_GAP;
  const lines: Line[] = [];

  for (const item of items) {
    const measured = measureItem(item, sizes, measure);
    const line = lines.at(-1);

    if (line && line.width + columnGap + measured.width <= maxWidth) {
      line.items.push(measured);
      line.width += columnGap + measured.width;
      line.height = Math.max(line.height, measured.height);
    } else {
      lines.push({
        items: [measured],
        width: measured.width,
        height: measured.height,
      });
    }
  }

  return {
    lines,
    width: Math.max(...lines.map(({ width }) => width)),
    height: lines.reduce(
      (total, { height }) => total + height,
      (lines.length - 1) * sizes.font * ROW_GAP,
    ),
  };
};

const findLargest = (
  min: number,
  max: number,
  fits: (value: number) => boolean,
) => {
  if (fits(max)) return max;

  let low = min;
  let high = max;
  for (let step = 0; step < FIT_STEPS; step += 1) {
    const middle = (low + high) / 2;
    if (fits(middle)) low = middle;
    else high = middle;
  }
  return low;
};

const fitText = (
  items: Item[],
  { finish, shape, textSize, size }: Composition,
  area: { width: number; height: number },
  measure: TextMeasurer,
) => {
  const minFont = Math.min(textSize, TEXT_SIZE_RANGE.min);

  const getSizes = (font: number, cutout: number): Sizes => ({
    font,
    cutout,
    margin: getFinishMargin(finish, shape, cutout),
  });

  const getBlock = (sizes: Sizes, source = items) =>
    createBlock(source, sizes, area.width, measure);
  const isInside = ({ width, height }: TextBlock) =>
    width <= area.width && height <= area.height;

  if (isInside(getBlock(getSizes(minFont, size)))) {
    const font = findLargest(minFont, textSize, (value) =>
      isInside(getBlock(getSizes(value, size))),
    );
    const sizes = getSizes(font, size);
    return { sizes, block: getBlock(sizes) };
  }

  const pieces = items.flatMap((item) =>
    splitItem(item, getSizes(minFont, size), area.width, measure),
  );
  const cutout = findLargest(0, size, (value) =>
    isInside(getBlock(getSizes(minFont, value), pieces)),
  );
  const sizes = getSizes(minFont, cutout);
  return { sizes, block: getBlock(sizes, pieces) };
};

const getLineX = (
  { align }: Composition,
  area: Area,
  lineWidth: number,
): number => {
  if (align === "left") return area.x;
  if (align === "right") return area.x + area.width - lineWidth;
  return area.x + (area.width - lineWidth) / 2;
};

export const layoutText = (
  composition: Composition,
  hasImage: boolean,
  section: Area,
  measure: TextMeasurer,
): TextLayout => {
  const area: Area = {
    x: section.x + PADDING,
    y: section.y + PADDING,
    width: Math.max(1, section.width - PADDING * 2),
    height: Math.max(1, section.height - PADDING * 2),
  };
  const { sizes, block } = fitText(
    createItems(composition, hasImage),
    composition,
    area,
    measure,
  );

  const layout: TextLayout = {
    fontSize: sizes.font,
    cutoutSize: sizes.cutout,
    texts: [],
    cutouts: [],
  };
  let y = area.y + (area.height - block.height) / 2;

  for (const line of block.lines) {
    const centerY = y + line.height / 2;
    let x = getLineX(composition, area, line.width);

    for (const item of line.items) {
      let partX = x;
      for (const part of item.parts) {
        if (part.type === "text") {
          layout.texts.push({ text: part.text, x: partX, centerY });
        } else {
          layout.cutouts.push({
            index: part.index,
            x: partX + sizes.margin,
            y: centerY - sizes.cutout / 2,
          });
        }
        partX += getPartWidth(part, sizes, measure) + SEPARATOR_GAP;
      }
      x += item.width + sizes.font * COLUMN_GAP;
    }

    y += line.height + sizes.font * ROW_GAP;
  }

  return layout;
};
