import {
  compareTemplate,
  createColorMap,
  type FrameView,
  type Signature,
  type TargetBox,
} from "./assinatura";

const LEARN_CONFIDENCE = 0.78;
const RELIABLE_COLOR = 0.3;
const MIN_COLOR_MATCH = 0.5;
const STRONG_TEMPLATE = 0.8;
const DISTANCE_PENALTY = 0.15;
const WIDE_REACH = 24;
const SIZE_RATE = 0.25;
const SIZE_RANGE = { min: 0.5, max: 2.5 };

export interface Match {
  box: TargetBox;
  confidence: number;
  colorMatch: number;
  shape: TargetBox | null;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export const canLearn = ({ confidence }: Match) =>
  confidence >= LEARN_CONFIDENCE;

export const findMatch = (
  frame: FrameView,
  signature: Signature,
  predicted: TargetBox,
  reach: number,
  isStrict: boolean,
): Match => {
  const { colorContrast, colorWeight } = signature;
  const colors = createColorMap(signature, frame, {
    ...predicted,
    width: predicted.width * 2.4 + reach * 2 + 4,
    height: predicted.height * 2.4 + reach * 2 + 4,
  });
  const evaluate = (x: number, y: number, minScore: number) => {
    const box = { ...predicted, x, y };
    const colorMatch = clamp(colors.getContrast(box) / colorContrast, -0.5, 1);
    const distance = Math.hypot(x - predicted.x, y - predicted.y) / reach;
    const baseScore =
      colorWeight * colorMatch - DISTANCE_PENALTY * distance ** 2;
    if (baseScore + 1 - colorWeight <= minScore) return null;
    const template = compareTemplate(signature, frame, box, isStrict);
    return {
      box,
      colorMatch,
      template,
      score: baseScore + (1 - colorWeight) * template,
    };
  };

  let best = evaluate(predicted.x, predicted.y, -Infinity) ?? {
    box: predicted,
    colorMatch: 0,
    template: 0,
    score: -Infinity,
  };
  const scan = (
    center: { x: number; y: number },
    range: number,
    step: number,
  ) => {
    for (let offsetY = -range; offsetY <= range; offsetY += step) {
      for (let offsetX = -range; offsetX <= range; offsetX += step) {
        const x = center.x + offsetX;
        const y = center.y + offsetY;
        const isAllowed =
          Math.hypot(x - predicted.x, y - predicted.y) <= reach &&
          x >= 0 &&
          x < frame.width &&
          y >= 0 &&
          y < frame.height;
        if (!isAllowed) continue;
        const candidate = evaluate(x, y, best.score);
        if (candidate && candidate.score > best.score) best = candidate;
      }
    }
  };
  const coarse = clamp(
    Math.floor(Math.min(predicted.width, predicted.height) / 4),
    reach > WIDE_REACH ? 2 : 1,
    4,
  );
  scan(predicted, Math.ceil(reach / coarse) * coarse, coarse);
  if (coarse > 1) scan({ ...best.box }, coarse - 1, 1);

  const { box, colorMatch, template } = best;
  const confidence =
    colorWeight * Math.max(0, colorMatch) +
    (1 - colorWeight) * Math.max(0, template);
  const isSimilar =
    colorContrast < RELIABLE_COLOR ||
    colorMatch >= MIN_COLOR_MATCH ||
    (template >= STRONG_TEMPLATE && colorMatch >= MIN_COLOR_MATCH / 2);
  const isReliable = colorContrast >= RELIABLE_COLOR;
  return {
    box,
    colorMatch,
    confidence: isSimilar ? confidence : 0,
    shape: isReliable ? colors.getShape(box) : null,
  };
};

export const adjustBox = (
  { box, shape, confidence, colorMatch }: Match,
  origin: { width: number; height: number },
): TargetBox => {
  if (!shape || colorMatch < 0.6) return box;
  const isClose =
    Math.abs(shape.x - box.x) <= box.width / 2 &&
    Math.abs(shape.y - box.y) <= box.height / 2;
  if (!isClose) return box;
  const resize = (current: number, seen: number, first: number) => {
    if (confidence < LEARN_CONFIDENCE) return current;
    const target = clamp(seen, current * 0.8, current * 1.25);
    return clamp(
      current + (target - current) * SIZE_RATE,
      first * SIZE_RANGE.min,
      first * SIZE_RANGE.max,
    );
  };
  return {
    x: box.x + (shape.x - box.x) * 0.7,
    y: box.y + (shape.y - box.y) * 0.7,
    width: resize(box.width, shape.width, origin.width),
    height: resize(box.height, shape.height, origin.height),
  };
};
