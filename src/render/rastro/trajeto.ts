import type { TargetBox } from "./assinatura";
import type { Shift } from "./camera";
import { smooth } from "./rastreamento";
import { MAX_GAP, MIN_CONFIDENCE, type Sighting } from "./seguidor";

export type Path = (Sighting | null)[];

const CENTER_WEIGHTS = [1, 2, 1];
const SIZE_WEIGHTS = [1, 2, 3, 2, 1];
const JUMP_COST = 0.5;
const MAX_JUMP = 4;
const MAX_CORRECTION = 0.1;

const mixBoxes = (from: TargetBox, to: TargetBox, amount: number) => ({
  x: from.x + (to.x - from.x) * amount,
  y: from.y + (to.y - from.y) * amount,
  width: from.width + (to.width - from.width) * amount,
  height: from.height + (to.height - from.height) * amount,
});

const getSize = ({ width, height }: TargetBox) => Math.max(width, height);

const getDistance = (first: TargetBox, second: TargetBox) =>
  Math.hypot(first.x - second.x, first.y - second.y);

const isSamePlace = (first: TargetBox, second: TargetBox) =>
  getDistance(first, second) <= Math.max(getSize(first), getSize(second)) / 2;

const getJump = (ahead?: Sighting, behind?: Sighting) =>
  ahead && behind
    ? Math.min(
        MAX_JUMP,
        getDistance(ahead.box, behind.box) / getSize(behind.box),
      ) * JUMP_COST
    : 0;

export const joinPaths = (
  path: Path,
  forward: Map<number, Sighting>,
  backward: Map<number, Sighting>,
  from: number,
  to: number,
) => {
  const getCost = (sighting?: Sighting) => 1 - (sighting?.confidence ?? 0);
  let cost = 0;
  for (let index = from; index <= to; index += 1) {
    cost += getCost(backward.get(index));
  }
  let bestCost = cost;
  let switchIndex = from;
  for (let index = from; index <= to; index += 1) {
    cost += getCost(forward.get(index)) - getCost(backward.get(index));
    const total = cost + getJump(forward.get(index), backward.get(index));
    if (total < bestCost) {
      bestCost = total;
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
) => ({ ...box, x: box.x + x * direction, y: box.y + y * direction });

export const fillShortGaps = (path: Path, camera: Shift[]) => {
  let last = -1;
  path.forEach((sighting, index) => {
    if (!sighting) return;
    const start = path[last];
    if (start && index - last > 1 && index - last <= MAX_GAP + 1) {
      const from = moveWithCamera(start.box, camera[last], -1);
      const to = moveWithCamera(sighting.box, camera[index], -1);
      for (let gap = last + 1; gap < index; gap += 1) {
        const amount = (gap - last) / (index - last);
        path[gap] = {
          box: moveWithCamera(mixBoxes(from, to, amount), camera[gap], 1),
          confidence: MIN_CONFIDENCE,
        };
      }
    }
    last = index;
  });
};

export const smoothPath = (
  path: Path,
  camera: Shift[],
  fixed: Set<number>,
): (TargetBox | null)[] => {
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
          ? [moveWithCamera(sighting.box, camera[start + position], -1)]
          : [],
      );
    const soften = (key: keyof TargetBox, weights: number[]) =>
      smooth(
        run.map((box) => box[key]),
        weights,
      );
    const x = soften("x", CENTER_WEIGHTS);
    const y = soften("y", CENTER_WEIGHTS);
    const width = soften("width", SIZE_WEIGHTS);
    const height = soften("height", SIZE_WEIGHTS);
    run.forEach((box, position) => {
      const index = start + position;
      const limit = getSize(box) * MAX_CORRECTION;
      const correct = (from: number, to: number) =>
        from + Math.min(limit, Math.max(-limit, to - from));
      const smoothed = {
        x: correct(box.x, x[position]),
        y: correct(box.y, y[position]),
        width: width[position],
        height: height[position],
      };
      boxes[index] = moveWithCamera(
        fixed.has(index) ? box : smoothed,
        camera[index],
        1,
      );
    });
    start = end;
  }
  return boxes;
};

export const alignToGrid = (
  boxes: (TargetBox | null)[],
  times: number[],
  step: number,
) =>
  boxes.map((box, index) => {
    const delay = index * step - times[index];
    if (!box || Math.abs(delay) < 1) return box;
    const other = delay > 0 ? index + 1 : index - 1;
    const neighbor = boxes[other];
    const span = Math.abs((times[other] ?? times[index]) - times[index]);
    if (!neighbor || span < step / 2) return box;
    return mixBoxes(box, neighbor, Math.min(1, Math.abs(delay) / span));
  });
