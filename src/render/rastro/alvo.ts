import {
  ANALYSIS_STEP,
  type TraceMap,
  type TraceTarget,
} from "../../constants/rastro";
import {
  compareTemplate,
  createColorMap,
  createFrameView,
  createSignature,
  findSeedBox,
  learnTemplate,
  type FrameView,
  type Signature,
  type TargetBox,
} from "./assinatura";
import { estimateCamera, type CameraPath, type Shift } from "./camera";
import type { PixelFrames } from "./evidencia";
import { smooth } from "./rastreamento";

export interface TargetSeed {
  time: number;
  x: number;
  y: number;
  pixels: Uint8Array;
}

export interface TargetInput extends PixelFrames {
  seeds: TargetSeed[];
  windowShare: number;
  step?: number;
}

interface Sighting {
  box: TargetBox;
  confidence: number;
}

type Path = (Sighting | null)[];

const TARGET_ID = 1;
const GRID_TOLERANCE = 2;
const MIN_CONFIDENCE = 0.5;
const RETURN_CONFIDENCE = 0.62;
const LEARN_CONFIDENCE = 0.78;
const RELIABLE_COLOR = 0.3;
const MIN_COLOR_MATCH = 0.5;
const STRONG_TEMPLATE = 0.8;
const DISTANCE_PENALTY = 0.15;
const VELOCITY_BLEND = 0.4;
const VELOCITY_DAMPING = 0.8;
const LOST_DAMPING = 0.6;
const FIRST_REACH = 0.05;
const MAX_REACH = 0.2;
const MIN_REACH = 5;
const WIDE_REACH = 12;
const MAX_GAP = 2;
const SIZE_RATE = 0.25;
const SIZE_RANGE = { min: 0.5, max: 2.5 };
const CENTER_WEIGHTS = [1, 2, 1];
const SIZE_WEIGHTS = [1, 2, 3, 2, 1];

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

interface Match extends Sighting {
  colorMatch: number;
  shape: TargetBox | null;
}

const findMatch = (
  frame: FrameView,
  signature: Signature,
  predicted: TargetBox,
  reach: number,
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
    const template = compareTemplate(signature, frame, box);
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
    3,
  );
  scan(predicted, Math.ceil(reach / coarse) * coarse, coarse);
  if (coarse > 1) scan(best.box, coarse - 1, 1);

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

const adjustBox = (
  { box, shape, confidence, colorMatch }: Match,
  origin: TargetBox,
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

interface Walk {
  from: number;
  to: number;
  direction: 1 | -1;
}

function* followTarget(
  frames: FrameView[],
  { path }: CameraPath,
  seedFrame: FrameView,
  origin: TargetBox,
  { from, to, direction }: Walk,
): Generator<number, Map<number, Sighting>> {
  const signature = createSignature(seedFrame, origin);
  const sightings = new Map<number, Sighting>();
  const longSide = Math.max(seedFrame.width, seedFrame.height);
  let box = origin;
  let velocity = { x: 0, y: 0 };
  let misses = 0;
  let isFirst = true;

  for (
    let index = from;
    direction > 0 ? index <= to : index >= to;
    index += direction
  ) {
    const previous = path[index - direction];
    const camera =
      isFirst || !previous
        ? { x: 0, y: 0 }
        : { x: path[index].x - previous.x, y: path[index].y - previous.y };
    const predicted = {
      ...box,
      x: clamp(
        box.x + camera.x + velocity.x * VELOCITY_DAMPING,
        0,
        seedFrame.width - 1,
      ),
      y: clamp(
        box.y + camera.y + velocity.y * VELOCITY_DAMPING,
        0,
        seedFrame.height - 1,
      ),
    };
    const size = Math.max(box.width, box.height);
    const reach = clamp(
      size * (0.7 + Math.min(misses, 12) * 0.35) +
        Math.hypot(velocity.x, velocity.y) +
        (sightings.size < 3 ? longSide * FIRST_REACH : 0),
      MIN_REACH,
      longSide * MAX_REACH,
    );
    const match = findMatch(frames[index], signature, predicted, reach);
    const isLost = misses > MAX_GAP;
    if (match.confidence >= (isLost ? RETURN_CONFIDENCE : MIN_CONFIDENCE)) {
      const adjusted = adjustBox(match, origin);
      const moved = {
        x: adjusted.x - box.x - camera.x,
        y: adjusted.y - box.y - camera.y,
      };
      if (isLost) velocity = { x: 0, y: 0 };
      else if (misses === 0) {
        const blend = isFirst ? 0 : VELOCITY_BLEND;
        velocity = {
          x: velocity.x + (moved.x - velocity.x) * blend,
          y: velocity.y + (moved.y - velocity.y) * blend,
        };
      }
      box = adjusted;
      misses = 0;
      sightings.set(index, { box, confidence: match.confidence });
      if (match.confidence >= LEARN_CONFIDENCE) {
        learnTemplate(signature, frames[index], box);
      }
    } else {
      misses += 1;
      box = { ...box, x: predicted.x, y: predicted.y };
      velocity = { x: velocity.x * LOST_DAMPING, y: velocity.y * LOST_DAMPING };
    }
    isFirst = false;
    yield 1;
  }
  return sightings;
}

const mixBoxes = (from: TargetBox, to: TargetBox, amount: number) => ({
  x: from.x + (to.x - from.x) * amount,
  y: from.y + (to.y - from.y) * amount,
  width: from.width + (to.width - from.width) * amount,
  height: from.height + (to.height - from.height) * amount,
});

const isSamePlace = (first: TargetBox, second: TargetBox) =>
  Math.hypot(first.x - second.x, first.y - second.y) <=
  Math.max(first.width, first.height, second.width, second.height) / 2;

const joinPaths = (
  path: Path,
  forward: Map<number, Sighting>,
  backward: Map<number, Sighting>,
  from: number,
  to: number,
) => {
  const getCost = (sighting: Sighting | undefined) =>
    1 - (sighting?.confidence ?? 0);
  let cost = 0;
  for (let index = from; index <= to; index += 1) {
    cost += getCost(backward.get(index));
  }
  let bestCost = cost;
  let switchIndex = from;
  for (let index = from; index <= to; index += 1) {
    cost += getCost(forward.get(index)) - getCost(backward.get(index));
    if (cost < bestCost) {
      bestCost = cost;
      switchIndex = index + 1;
    }
  }
  for (let index = from; index <= to; index += 1) {
    const ahead = forward.get(index);
    const behind = backward.get(index);
    if (ahead && behind && isSamePlace(ahead.box, behind.box)) {
      const amount = (index - from + 1) / (to - from + 2);
      path[index] = {
        box: mixBoxes(ahead.box, behind.box, amount),
        confidence: Math.max(ahead.confidence, behind.confidence),
      };
    } else {
      path[index] = (index < switchIndex ? ahead : behind) ?? null;
    }
  }
};

const moveWithCamera = (
  box: TargetBox,
  { x, y }: Shift,
  direction: 1 | -1,
) => ({
  ...box,
  x: box.x + x * direction,
  y: box.y + y * direction,
});

const fillShortGaps = (path: Path, camera: CameraPath) => {
  let last = -1;
  path.forEach((sighting, index) => {
    if (!sighting) return;
    const start = path[last];
    if (start && index - last > 1 && index - last <= MAX_GAP + 1) {
      const from = moveWithCamera(start.box, camera.path[last], -1);
      const to = moveWithCamera(sighting.box, camera.path[index], -1);
      for (let gap = last + 1; gap < index; gap += 1) {
        const amount = (gap - last) / (index - last);
        path[gap] = {
          box: moveWithCamera(mixBoxes(from, to, amount), camera.path[gap], 1),
          confidence: MIN_CONFIDENCE,
        };
      }
    }
    last = index;
  });
};

const smoothPath = (path: Path, camera: CameraPath, fixed: Set<number>) => {
  const boxes: (TargetBox | null)[] = path.map(() => null);
  let start = 0;
  while (start < path.length) {
    if (!path[start]) {
      start += 1;
      continue;
    }
    let end = start;
    while (end < path.length && path[end]) end += 1;
    const run = path
      .slice(start, end)
      .flatMap((sighting, position) =>
        sighting
          ? [moveWithCamera(sighting.box, camera.path[start + position], -1)]
          : [],
      );
    const x = smooth(
      run.map((box) => box.x),
      CENTER_WEIGHTS,
    );
    const y = smooth(
      run.map((box) => box.y),
      CENTER_WEIGHTS,
    );
    const width = smooth(
      run.map((box) => box.width),
      SIZE_WEIGHTS,
    );
    const height = smooth(
      run.map((box) => box.height),
      SIZE_WEIGHTS,
    );
    run.forEach((box, position) => {
      const index = start + position;
      const smoothed = {
        x: x[position],
        y: y[position],
        width: width[position],
        height: height[position],
      };
      boxes[index] = moveWithCamera(
        fixed.has(index) ? box : smoothed,
        camera.path[index],
        1,
      );
    });
    start = end;
  }
  return boxes;
};

const toTarget = (
  { x, y, width, height }: TargetBox,
  frameWidth: number,
  frameHeight: number,
): TraceTarget => ({
  id: TARGET_ID,
  x: (x - width / 2) / frameWidth,
  y: (y - height / 2) / frameHeight,
  w: width / frameWidth,
  h: height / frameHeight,
  area: (width * height) / (frameWidth * frameHeight),
  score: 1,
});

interface Anchor {
  frame: FrameView;
  box: TargetBox;
  before: number;
  after: number;
}

export function* trackTargetInSteps(
  input: TargetInput,
): Generator<number, TraceMap> {
  const { width, height, windowShare, step = ANALYSIS_STEP } = input;
  const frames = input.frames.map((frame) =>
    createFrameView(frame, width, height),
  );
  const camera = estimateCamera(input);
  const last = frames.length - 1;
  const path: Path = frames.map(() => null);
  const fixed = new Set<number>();
  const windowSize = windowShare * Math.max(width, height);

  const anchors = [...input.seeds]
    .sort((first, second) => first.time - second.time)
    .map(({ time, x, y, pixels }): Anchor => {
      const frame = createFrameView(pixels, width, height);
      const box = findSeedBox(frame, x * width, y * height, windowSize);
      const nearest = clamp(Math.round(time / step), 0, last);
      if (Math.abs(nearest * step - time) <= GRID_TOLERANCE) {
        path[nearest] = { box, confidence: 1 };
        fixed.add(nearest);
        return { frame, box, before: nearest - 1, after: nearest + 1 };
      }
      const before = Math.min(last, Math.floor(time / step));
      return { frame, box, before, after: before + 1 };
    });

  const total = Math.max(1, frames.length * 2);
  let done = 0;
  function* follow(anchor: Anchor, walk: Walk) {
    const steps = followTarget(frames, camera, anchor.frame, anchor.box, walk);
    let result = steps.next();
    while (!result.done) {
      done += 1;
      yield Math.min(1, done / total);
      result = steps.next();
    }
    return result.value;
  }

  for (let index = 0; index <= anchors.length; index += 1) {
    const previous = anchors[index - 1];
    const next = anchors[index];
    const from = previous ? previous.after : 0;
    const to = next ? next.before : last;
    if (from > to) continue;
    const forward = previous
      ? yield* follow(previous, { from, to, direction: 1 })
      : new Map<number, Sighting>();
    const backward = next
      ? yield* follow(next, { from: to, to: from, direction: -1 })
      : new Map<number, Sighting>();
    joinPaths(path, forward, backward, from, to);
  }

  fillShortGaps(path, camera);
  const samples = smoothPath(path, camera, fixed).map((box, index) => ({
    time: index * step,
    targets: box ? [toTarget(box, width, height)] : [],
  }));
  return { step, samples };
}

export const trackTarget = (input: TargetInput): TraceMap => {
  const steps = trackTargetInSteps(input);
  let result = steps.next();
  while (!result.done) result = steps.next();
  return result.value;
};
