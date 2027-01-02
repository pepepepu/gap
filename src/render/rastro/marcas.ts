import type { FontId } from "../../constants/composicao";
import { TRACE_MODE } from "../../constants/modos";
import {
  DEFAULT_WORD,
  type TraceMark,
  type TraceScene,
} from "../../constants/rastro";
import { getContrast, getReadableColor } from "../../utils/cor";
import { getArtFont } from "../desenho";
import type { Area } from "../geometria";
import {
  drawDelimiter,
  getSymbolAdvance,
} from "../retrospectiva/delimitadores";
import { clamp } from "../retrospectiva/modelo";
import type { PlacedTarget } from "./alvos";

export interface MarkedTarget extends PlacedTarget {
  frame: Area;
  color: string;
}

const FIXED_SIZE = 150;
const MIN_SIZE = 60;
const PADDING = 10;
const SYMBOL_GAP = 10;
const SYMBOL_SHARE = 0.26;
const MIN_SYMBOL_WIDTH = 36;
const MAX_SYMBOL_WIDTH = 84;
const MAX_THICKNESS = 14;
const LINK_WIDTH = 3;
const LINK_REACH = 0.42;
const LINKS_PER_TARGET = 2;
const MIN_BRAND_CONTRAST = 1.5;
const RANDOM_COLORS = [
  TRACE_MODE.color,
  "#FF2A2A",
  "#00AEEF",
  "#00B84C",
  "#EC008C",
  "#1A5CFF",
];

export const getFrameArea = (
  { x, y, width, height }: Area,
  markSize: TraceScene["markSize"],
): Area => {
  const isFixed = markSize === "fixo";
  const frameWidth = isFixed
    ? FIXED_SIZE
    : Math.max(MIN_SIZE, width + PADDING * 2);
  const frameHeight = isFixed
    ? FIXED_SIZE
    : Math.max(MIN_SIZE, height + PADDING * 2);
  return {
    x: x + (width - frameWidth) / 2,
    y: y + (height - frameHeight) / 2,
    width: frameWidth,
    height: frameHeight,
  };
};

const getPaper = ({
  background,
  paperColor,
  pulseColor,
}: Pick<TraceScene, "background" | "paperColor" | "pulseColor">) => {
  if (background === "pulso") return pulseColor;
  return background === "vazado" ? paperColor : null;
};

export const getMarkColor = (
  scene: Pick<
    TraceScene,
    | "markColorMode"
    | "markColor"
    | "mediaColor"
    | "background"
    | "paperColor"
    | "pulseColor"
  >,
  id: number,
) => {
  const { markColorMode, markColor, mediaColor } = scene;
  if (markColorMode === "midia" && mediaColor) return mediaColor;
  if (markColorMode === "aleatorio") {
    const paper = getPaper(scene);
    const colors = paper
      ? RANDOM_COLORS.filter(
          (color) => getContrast(color, paper) >= MIN_BRAND_CONTRAST,
        )
      : RANDOM_COLORS;
    return colors[(id - 1) % colors.length];
  }
  return markColor;
};

export const getWordParts = (word: string) => {
  const text = word.trim() || DEFAULT_WORD;
  const words = text.split(/\s+/);
  return words.length > 1 ? words : [...text];
};

const drawSymbol = (
  context: CanvasRenderingContext2D,
  symbol: "//" | "[]",
  { frame, color }: MarkedTarget,
) => {
  const width = clamp(
    frame.height * SYMBOL_SHARE,
    MIN_SYMBOL_WIDTH,
    MAX_SYMBOL_WIDTH,
  );
  const advance = width * getSymbolAdvance(symbol) + SYMBOL_GAP;
  const area = { y: frame.y, width, height: frame.height };
  drawDelimiter(
    context,
    symbol,
    "left",
    { ...area, x: frame.x - advance },
    color,
    MAX_THICKNESS,
  );
  drawDelimiter(
    context,
    symbol,
    "right",
    { ...area, x: frame.x + frame.width + advance - width },
    color,
    MAX_THICKNESS,
  );
};

const drawFrame = (
  context: CanvasRenderingContext2D,
  { x, y, width, height }: Area,
  color: string,
  thickness: number,
) => {
  context.fillStyle = color;
  context.fillRect(x, y, width, thickness);
  context.fillRect(x, y + height - thickness, width, thickness);
  context.fillRect(x, y + thickness, thickness, height - thickness * 2);
  context.fillRect(
    x + width - thickness,
    y + thickness,
    thickness,
    height - thickness * 2,
  );
};

const drawTarget = (
  context: CanvasRenderingContext2D,
  { frame, color }: MarkedTarget,
) => {
  const { x, y, width, height } = frame;
  const thickness = 5;
  const reach = clamp(Math.min(width, height) * 0.24, 14, 54);
  context.fillStyle = color;
  [x, x + width - reach].forEach((left) =>
    [y, y + height - thickness].forEach((top) =>
      context.fillRect(left, top, reach, thickness),
    ),
  );
  [x, x + width - thickness].forEach((left) =>
    [y, y + height - reach].forEach((top) =>
      context.fillRect(left, top, thickness, reach),
    ),
  );
  const centerX = x + width / 2;
  const centerY = y + height / 2;
  context.fillRect(centerX - 14, centerY - 2, 28, 4);
  context.fillRect(centerX - 2, centerY - 14, 4, 28);
};

const drawPlate = (
  context: CanvasRenderingContext2D,
  text: string,
  { x, y, width, height }: Area,
  color: string,
  font: FontId,
) => {
  const reference = 100;
  context.font = getArtFont(font, reference);
  const measured = context.measureText(text).width / reference;
  const size = Math.min(height * 0.72, (width * 0.82) / measured);
  context.fillStyle = color;
  context.fillRect(x, y, width, height);
  context.font = getArtFont(font, size);
  context.textAlign = "center";
  context.textBaseline = "alphabetic";
  const metrics = context.measureText(text);
  context.fillStyle = getReadableColor(color);
  context.fillText(
    text,
    x + width / 2,
    y +
      height / 2 +
      (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2,
  );
};

const LABEL_HEIGHT = 46;

const drawIndex = (
  context: CanvasRenderingContext2D,
  target: MarkedTarget,
  { font }: TraceScene,
) => {
  const { frame, color, id } = target;
  const label = String(id).padStart(2, "0");
  drawFrame(context, frame, color, 5);
  const width = LABEL_HEIGHT * Math.max(1.4, label.length * 0.7);
  const y =
    frame.y >= LABEL_HEIGHT ? frame.y - LABEL_HEIGHT : Math.max(0, frame.y);
  drawPlate(
    context,
    label,
    { x: Math.max(0, frame.x), y, width, height: LABEL_HEIGHT },
    color,
    font,
  );
};

const drawWord = (
  context: CanvasRenderingContext2D,
  target: MarkedTarget,
  { word, font, background }: TraceScene,
) => {
  const { frame, color, order } = target;
  const parts = getWordParts(word);
  const text = parts[order % parts.length];
  const isCut = background === "vazado";
  const side = Math.min(frame.width, frame.height) * (isCut ? 0.42 : 1);
  if (isCut) drawFrame(context, frame, color, 5);
  drawPlate(
    context,
    text,
    {
      x: isCut ? frame.x : frame.x + (frame.width - side) / 2,
      y: isCut ? frame.y : frame.y + (frame.height - side) / 2,
      width: side,
      height: side,
    },
    color,
    font,
  );
};

const drawSolid = (
  context: CanvasRenderingContext2D,
  { frame, color, id }: MarkedTarget,
  { background, paperColor }: TraceScene,
) => {
  const { x, y, width, height } = frame;
  if (background === "vazado") {
    const thickness = clamp(Math.min(width, height) * 0.12, 10, 36);
    drawFrame(context, frame, color, thickness);
    return;
  }
  context.fillStyle = color;
  context.fillRect(x, y, width, height);
  context.fillStyle =
    paperColor === color ? getReadableColor(color) : paperColor;
  context.fillRect(
    x + ((id % 3) * width) / 3,
    y + ((id % 4) * height) / 4,
    width / 3,
    height / 4,
  );
};

const MARKS: Record<
  TraceMark,
  (
    context: CanvasRenderingContext2D,
    target: MarkedTarget,
    scene: TraceScene,
  ) => void
> = {
  barras: (context, target) => drawSymbol(context, "//", target),
  colchetes: (context, target) => drawSymbol(context, "[]", target),
  mira: drawTarget,
  indice: drawIndex,
  palavra: drawWord,
  blocos: drawSolid,
};

export const drawMark = (
  context: CanvasRenderingContext2D,
  target: MarkedTarget,
  scene: TraceScene,
) => MARKS[scene.mark](context, target, scene);

const getCenter = ({ x, y, width, height }: Area) => ({
  x: x + width / 2,
  y: y + height / 2,
});

const getExit = (frame: Area, dx: number, dy: number) =>
  Math.min(
    dx === 0 ? Infinity : frame.width / 2 / Math.abs(dx),
    dy === 0 ? Infinity : frame.height / 2 / Math.abs(dy),
  );

export interface Link {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  color: string;
}

export const getLinks = (
  targets: MarkedTarget[],
  page: { width: number; height: number },
  isUnlimited = false,
): Link[] => {
  const reach = isUnlimited
    ? Infinity
    : Math.hypot(page.width, page.height) * LINK_REACH;
  const links = new Map<string, Link>();
  targets.forEach((target) => {
    const from = getCenter(target.frame);
    targets
      .filter(({ id }) => id !== target.id)
      .map((other) => {
        const to = getCenter(other.frame);
        return {
          other,
          to,
          distance: Math.hypot(to.x - from.x, to.y - from.y),
        };
      })
      .filter(({ distance }) => distance > 0 && distance <= reach)
      .sort((a, b) => a.distance - b.distance || a.other.id - b.other.id)
      .slice(0, LINKS_PER_TARGET)
      .forEach(({ other, to }) => {
        const key = [target.id, other.id].sort((a, b) => a - b).join("-");
        if (links.has(key)) return;
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const start = getExit(target.frame, dx, dy);
        const end = 1 - getExit(other.frame, dx, dy);
        if (end <= start) return;
        links.set(key, {
          fromX: from.x + dx * start,
          fromY: from.y + dy * start,
          toX: from.x + dx * end,
          toY: from.y + dy * end,
          color: target.id < other.id ? target.color : other.color,
        });
      });
  });
  return [...links.values()];
};

export const drawLinks = (context: CanvasRenderingContext2D, links: Link[]) => {
  context.lineWidth = LINK_WIDTH;
  context.lineCap = "butt";
  links.forEach(({ fromX, fromY, toX, toY, color }) => {
    context.strokeStyle = color;
    context.beginPath();
    context.moveTo(fromX, fromY);
    context.lineTo(toX, toY);
    context.stroke();
  });
};
