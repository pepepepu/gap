import type { Shift } from "./camera";
import { getLuma } from "./pixels";

const BLOCK = 24;
const SAMPLE_STEP = 3;
const SAMPLE_SIDE = BLOCK / SAMPLE_STEP;
const SAMPLE_COUNT = SAMPLE_SIDE ** 2;
const COLUMNS = 5;
const ROWS = 7;
const COARSE_STEP = 2;
const MAX_COST = 14;
const MIN_COST = 2.5;
const MIN_BLOCKS = 3;
const MIN_ADVANTAGE = 1.5;
const IMPROVEMENT = 0.75;
const SHIFT_PENALTY = 0.02;
const DETAIL_REACH = 3;
const KEY_REACH = 0.08;
const KEY_INTERVAL = 10;

interface Block {
  left: number;
  top: number;
}

const placeBlocks = (width: number, height: number, reach: number): Block[] => {
  const marginX = Math.min(reach, Math.max(0, (width - BLOCK) / 4));
  const marginY = Math.min(reach, Math.max(0, (height - BLOCK) / 4));
  const spread = (length: number, margin: number, count: number) =>
    Array.from({ length: count }, (_, index) =>
      Math.round(
        margin + ((length - BLOCK - margin * 2) * index) / (count - 1),
      ),
    );
  const isTall = height >= width;
  const lefts = spread(width, marginX, isTall ? COLUMNS : ROWS);
  const tops = spread(height, marginY, isTall ? ROWS : COLUMNS);
  return tops.flatMap((top) => lefts.map((left) => ({ left, top })));
};

const differences = new Float32Array(SAMPLE_COUNT);

const getBlockCost = (
  first: Uint8Array,
  second: Uint8Array,
  width: number,
  height: number,
  { left, top }: Block,
  shift: Shift,
) => {
  const targetLeft = left + shift.x;
  const targetTop = top + shift.y;
  if (
    targetLeft < 0 ||
    targetTop < 0 ||
    targetLeft + BLOCK > width ||
    targetTop + BLOCK > height
  ) {
    return MAX_COST;
  }
  let total = 0;
  let count = 0;
  for (let row = 0; row < BLOCK; row += SAMPLE_STEP) {
    const from = (top + row) * width + left;
    const to = (targetTop + row) * width + targetLeft;
    for (let column = 0; column < BLOCK; column += SAMPLE_STEP) {
      const difference = second[to + column] - first[from + column];
      differences[count] = difference;
      total += difference;
      count += 1;
    }
  }
  const average = total / count;
  let cost = 0;
  for (let index = 0; index < count; index += 1) {
    cost += Math.abs(differences[index] - average);
  }
  return Math.min(MAX_COST, cost / count);
};

const findGlobalShift = (
  first: Uint8Array,
  second: Uint8Array,
  width: number,
  height: number,
  recent: Shift,
  reach: number,
): Shift | null => {
  const blocks = placeBlocks(width, height, reach);
  const measure = (shift: Shift) =>
    blocks.map((block) =>
      getBlockCost(first, second, width, height, block, shift),
    );
  const getTotal = (shift: Shift, limit: number) => {
    let total =
      Math.hypot(shift.x - recent.x, shift.y - recent.y) *
      SHIFT_PENALTY *
      blocks.length;
    for (const block of blocks) {
      total += getBlockCost(first, second, width, height, block, shift);
      if (total >= limit) return Infinity;
    }
    return total;
  };

  let best = recent;
  let bestTotal = getTotal(recent, Infinity);
  const scan = (center: Shift, range: number, step: number) => {
    for (let y = -range; y <= range; y += step) {
      for (let x = -range; x <= range; x += step) {
        const shift = { x: center.x + x, y: center.y + y };
        const total = getTotal(shift, bestTotal);
        if (total < bestTotal) {
          bestTotal = total;
          best = shift;
        }
      }
    }
  };
  const start = { ...recent };
  scan(start, reach - (reach % COARSE_STEP), COARSE_STEP);
  scan({ ...best }, COARSE_STEP - 1, 1);

  if (best.x === 0 && best.y === 0) return best;
  const still = measure({ x: 0, y: 0 });
  const moved = measure(best);
  let improved = 0;
  let worsened = 0;
  still.forEach((cost, index) => {
    if (moved[index] === MAX_COST) return;
    if (cost >= MIN_COST && moved[index] < cost * IMPROVEMENT) improved += 1;
    if (moved[index] >= MIN_COST && moved[index] > cost / IMPROVEMENT) {
      worsened += 1;
    }
  });
  return improved >= MIN_BLOCKS && improved >= worsened * MIN_ADVANTAGE
    ? best
    : null;
};

const getDetail = (luma: Uint8Array, width: number, height: number) => {
  const stride = width + 1;
  const integral = new Uint32Array(stride * (height + 1));
  for (let y = 0; y < height; y += 1) {
    let total = 0;
    for (let x = 0; x < width; x += 1) {
      total += luma[y * width + x];
      integral[(y + 1) * stride + x + 1] = integral[y * stride + x + 1] + total;
    }
  }
  const detail = new Uint8Array(luma.length);
  for (let y = 0; y < height; y += 1) {
    const top = Math.max(0, y - DETAIL_REACH);
    const bottom = Math.min(height, y + DETAIL_REACH + 1);
    for (let x = 0; x < width; x += 1) {
      const left = Math.max(0, x - DETAIL_REACH);
      const right = Math.min(width, x + DETAIL_REACH + 1);
      const total =
        integral[bottom * stride + right] -
        integral[bottom * stride + left] -
        integral[top * stride + right] +
        integral[top * stride + left];
      const average = total / ((right - left) * (bottom - top));
      detail[y * width + x] = Math.min(
        255,
        Math.max(0, 128 + luma[y * width + x] - average),
      );
    }
  }
  return detail;
};

export const createSteadyCamera = (
  width: number,
  height: number,
  maxShift: number,
) => {
  const path: Shift[] = [];
  let key = { index: 0, luma: new Uint8Array(0) };
  return (pixels: Uint8Array) => {
    const index = path.length;
    const luma = getDetail(getLuma(pixels), width, height);
    if (index === 0) {
      path.push({ x: 0, y: 0 });
      key = { index, luma };
      return { x: 0, y: 0 };
    }
    const origin = path[key.index];
    const last = path[index - 1];
    const recent = { x: last.x - origin.x, y: last.y - origin.y };
    const shift = findGlobalShift(
      key.luma,
      luma,
      width,
      height,
      recent,
      maxShift,
    );
    const current = shift
      ? { x: origin.x + shift.x, y: origin.y + shift.y }
      : last;
    path.push(current);
    const isFar =
      Math.abs(current.x - origin.x) > width * KEY_REACH ||
      Math.abs(current.y - origin.y) > height * KEY_REACH;
    if (index - key.index >= KEY_INTERVAL || (isFar && shift)) {
      key = { index, luma };
    }
    return current;
  };
};
