import type { FontId } from "../../constants/composicao";
import { getArtFont } from "../desenho";
import type { Area } from "../geometria";
import { REFERENCE_SIZE } from "./modelo";

const MAX_FONT_SIZE = 230;
const LINE_SPACE = 0.12;
const MAX_WORD_SPACE = 0.8;
const MAX_LINE_TRACKING = 0.12;
const MAX_WORD_TRACKING = 0.5;

interface Metrics {
  left: number;
  width: number;
}

interface Layout {
  lines: string[];
  metrics: Metrics[];
  fontSize: number;
  ascent: number;
  lineHeight: number;
  height: number;
}

interface Piece {
  text: string;
  offset: number;
  letters: number;
  spaces: number;
}

const getWords = (text: string) => text.split(/\s+/).filter(Boolean);

const getLetters = (text: string) =>
  [...text.normalize("NFC")].reduce<string[]>((letters, letter) => {
    if (letters.length > 0 && /[\p{M}\u200D]/u.test(letter)) {
      letters[letters.length - 1] += letter;
    } else {
      letters.push(letter);
    }
    return letters;
  }, []);

const getMetrics = (
  context: CanvasRenderingContext2D,
  line: string,
): Metrics => {
  const { actualBoundingBoxLeft, actualBoundingBoxRight } =
    context.measureText(line);
  return {
    left: actualBoundingBoxLeft / REFERENCE_SIZE,
    width: (actualBoundingBoxLeft + actualBoundingBoxRight) / REFERENCE_SIZE,
  };
};

const getCandidates = (words: string[]) => [
  [words.join(" ")],
  ...words
    .slice(1)
    .map((_, index) => [
      words.slice(0, index + 1).join(" "),
      words.slice(index + 1).join(" "),
    ]),
];

const getScore = (
  { lines, metrics, fontSize }: Layout,
  width: number,
): number => {
  if (lines.length === 1) return fontSize;

  const fill = Math.min(...metrics.map((line) => line.width)) * fontSize;
  const isLoose = lines.some((line, index) => {
    if (line.includes(" ")) return false;
    const free = width - metrics[index].width * fontSize;
    const spaces = getLetters(line).length - 1;
    return free > spaces * fontSize * MAX_WORD_TRACKING;
  });
  return fontSize * (0.55 + (0.45 * fill) / width) * (isLoose ? 0.4 : 1);
};

const createLayout = (
  context: CanvasRenderingContext2D,
  lines: string[],
  { width, height }: Area,
): Layout => {
  const { actualBoundingBoxAscent, actualBoundingBoxDescent } =
    context.measureText(lines.join(" "));
  const ascent = actualBoundingBoxAscent / REFERENCE_SIZE;
  const inkHeight =
    ascent + Math.max(0, actualBoundingBoxDescent) / REFERENCE_SIZE;
  const lineHeight = inkHeight + LINE_SPACE;
  const blockHeight = inkHeight + lineHeight * (lines.length - 1);
  const metrics = lines.map((line) => getMetrics(context, line));
  const fontSize = Math.min(
    MAX_FONT_SIZE,
    height / blockHeight,
    ...metrics.map((line) => width / line.width),
  );
  return {
    lines,
    metrics,
    fontSize,
    ascent: ascent * fontSize,
    lineHeight: lineHeight * fontSize,
    height: blockHeight * fontSize,
  };
};

const getPieces = (
  context: CanvasRenderingContext2D,
  line: string,
  isTracked: boolean,
): Piece[] => {
  let prefix = "";
  let letters = 0;

  return getWords(line).flatMap((word, spaces) => {
    const parts = isTracked ? getLetters(word) : [word];
    const pieces = parts.map((text, index) => {
      const offset = context.measureText(prefix).width;
      prefix += text;
      if (index > 0) letters += 1;
      return { text, offset, letters, spaces };
    });
    prefix += " ";
    return pieces;
  });
};

const drawLine = (
  context: CanvasRenderingContext2D,
  line: string,
  { x, width }: Area,
  baseline: number,
  fontSize: number,
  isSpread: boolean,
) => {
  const words = getWords(line);
  const spaces = words.length - 1;
  const letterSpaces = words.reduce(
    (total, word) => total + getLetters(word).length - 1,
    0,
  );
  const edges = context.measureText(line);
  const isTracked =
    letterSpaces > 0 &&
    (spaces === 0 ||
      (!isSpread && width - edges.width > spaces * fontSize * MAX_WORD_SPACE));
  const pieces = getPieces(context, line, isTracked);
  const last = pieces[pieces.length - 1];
  const free =
    width -
    edges.actualBoundingBoxLeft -
    last.offset -
    context.measureText(last.text).actualBoundingBoxRight;
  const tracking = !isTracked
    ? 0
    : spaces === 0
      ? free / letterSpaces
      : Math.min(
          fontSize * MAX_LINE_TRACKING,
          Math.max(0, free - spaces * fontSize * MAX_WORD_SPACE) / letterSpaces,
        );
  const wordSpace = spaces ? (free - tracking * letterSpaces) / spaces : 0;

  pieces.forEach((piece) =>
    context.fillText(
      piece.text,
      x +
        edges.actualBoundingBoxLeft +
        piece.offset +
        piece.letters * tracking +
        piece.spaces * wordSpace,
      baseline,
    ),
  );
};

export const drawJustifiedText = (
  context: CanvasRenderingContext2D,
  text: string,
  font: FontId,
  area: Area,
) => {
  const words = getWords(text);
  if (words.length === 0) return;

  context.font = getArtFont(font, REFERENCE_SIZE);
  context.textAlign = "left";
  const layout = getCandidates(words)
    .map((lines) => createLayout(context, lines, area))
    .reduce((best, candidate) =>
      getScore(candidate, area.width) > getScore(best, area.width)
        ? candidate
        : best,
    );
  const top = area.y + (area.height - layout.height) / 2;
  const isSpread = layout.lines.length === 1 && words.length === 2;

  context.font = getArtFont(font, layout.fontSize);
  layout.lines.forEach((line, index) =>
    drawLine(
      context,
      line,
      area,
      top + layout.ascent + index * layout.lineHeight,
      layout.fontSize,
      isSpread,
    ),
  );
};
