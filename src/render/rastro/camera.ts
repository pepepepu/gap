import type { PixelFrames } from "./evidencia";
import { getLuma } from "./pixels";

const MAX_SHIFT = 12;
const FINE_SHIFT = 2;
const GRID = 4;
const MIN_CHANGE = 10;
const MIN_CELL_SHARE = 0.03;
const MIN_CELLS = 8;
const MIN_DEVIATION = 0.5;
const SHIFT_PENALTY = 0.002;
const MAX_REMAINING = 0.7;
const MIN_IMPROVED = 0.7;
const MAX_EXPOSURE_CHANGE = 30;
const KEY_REACH = 0.08;
const KEY_INTERVAL = 10;

export interface Shift {
  x: number;
  y: number;
}

const STILL: Shift = { x: 0, y: 0 };

interface Profiles {
  columns: Float32Array;
  rows: Float32Array;
}

const getAverage = (values: Float32Array | Uint8Array) => {
  let total = 0;
  for (let index = 0; index < values.length; index += 1) total += values[index];
  return total / values.length;
};

const normalize = (values: Float32Array) => {
  const average = getAverage(values);
  const energy =
    values.reduce((total, value) => total + (value - average) ** 2, 0) /
    values.length;
  const deviation = Math.max(MIN_DEVIATION, Math.sqrt(energy));
  return values.map((value) => (value - average) / deviation);
};

const getProfiles = (
  luma: Uint8Array,
  width: number,
  height: number,
): Profiles => {
  const columns = new Float32Array(width);
  const rows = new Float32Array(height);
  for (let index = 0; index < luma.length; index += 1) {
    const column = index % width;
    columns[column] += luma[index] / height;
    rows[(index - column) / width] += luma[index] / width;
  }
  return { columns: normalize(columns), rows: normalize(rows) };
};

const findShift = (
  first: Float32Array,
  second: Float32Array,
  center: number,
  reach: number,
) => {
  let best = center;
  let bestCost = Infinity;
  for (let shift = center - reach; shift <= center + reach; shift += 1) {
    const start = Math.max(0, -shift);
    const end = Math.min(first.length, first.length - shift);
    if (end - start < first.length / 3) continue;
    let cost = 0;
    for (let index = start; index < end; index += 1) {
      cost += Math.abs(first[index] - second[index + shift]);
    }
    cost = cost / (end - start) + Math.abs(shift - center) * SHIFT_PENALTY;
    if (cost < bestCost) {
      bestCost = cost;
      best = shift;
    }
  }
  return best;
};

const measureChange = (
  first: Uint8Array,
  second: Uint8Array,
  width: number,
  height: number,
  shift: Shift,
) => {
  const changed = new Uint32Array(GRID ** 2);
  const compared = new Uint32Array(GRID ** 2);
  const exposure = getAverage(second) - getAverage(first);
  for (let y = 0; y < height; y += 1) {
    const row = y + shift.y;
    if (row < 0 || row >= height) continue;
    for (let x = 0; x < width; x += 1) {
      const column = x + shift.x;
      if (column < 0 || column >= width) continue;
      const cell =
        Math.floor((y * GRID) / height) * GRID + Math.floor((x * GRID) / width);
      const difference =
        second[row * width + column] - first[y * width + x] - exposure;
      compared[cell] += 1;
      if (Math.abs(difference) >= MIN_CHANGE) changed[cell] += 1;
    }
  }
  return [...changed].map((count, cell) =>
    compared[cell] > 0 ? count / compared[cell] : 0,
  );
};

const explainsChange = (before: number[], after: number[]) => {
  const changed = before.flatMap((share, cell) =>
    share >= MIN_CELL_SHARE ? [after[cell] < share * MAX_REMAINING] : [],
  );
  const improved = changed.filter(Boolean).length;
  return improved >= changed.length * MIN_IMPROVED;
};

export interface CameraPath {
  path: Shift[];
  align: (from: number, to: number) => Shift;
}

export const estimateCamera = ({
  frames,
  width,
  height,
}: PixelFrames): CameraPath => {
  const lumas = frames.map(getLuma);
  const exposures = lumas.map(getAverage);
  const profiles = lumas.map((luma) => getProfiles(luma, width, height));
  const path: Shift[] = [STILL];
  let key = 0;
  for (let index = 1; index < frames.length; index += 1) {
    const recent = {
      x: path[index - 1].x - path[key].x,
      y: path[index - 1].y - path[key].y,
    };
    const hasFlash =
      Math.abs(exposures[index] - exposures[key]) > MAX_EXPOSURE_CHANGE;
    if (hasFlash && index - key < KEY_INTERVAL) {
      path.push(path[index - 1]);
      continue;
    }
    const compare = (shift: Shift) =>
      measureChange(lumas[key], lumas[index], width, height, shift);
    const still = compare(STILL);
    let shift = STILL;
    const changedCells = still.filter((share) => share >= MIN_CELL_SHARE);
    if (changedCells.length >= MIN_CELLS) {
      const found = {
        x: findShift(
          profiles[key].columns,
          profiles[index].columns,
          recent.x,
          MAX_SHIFT,
        ),
        y: findShift(
          profiles[key].rows,
          profiles[index].rows,
          recent.y,
          MAX_SHIFT,
        ),
      };
      const isBounded =
        Math.abs(found.x - recent.x) < MAX_SHIFT &&
        Math.abs(found.y - recent.y) < MAX_SHIFT;
      if (isBounded && explainsChange(still, compare(found))) shift = found;
    }
    path.push({ x: path[key].x + shift.x, y: path[key].y + shift.y });
    const isFar =
      Math.abs(shift.x) > width * KEY_REACH ||
      Math.abs(shift.y) > height * KEY_REACH;
    if (isFar || index - key >= KEY_INTERVAL) key = index;
  }

  return {
    path,
    align: (from, to) => {
      const x = path[to].x - path[from].x;
      const y = path[to].y - path[from].y;
      if (x === 0 && y === 0) return { x, y };
      return {
        x: findShift(
          profiles[from].columns,
          profiles[to].columns,
          x,
          FINE_SHIFT,
        ),
        y: findShift(profiles[from].rows, profiles[to].rows, y, FINE_SHIFT),
      };
    },
  };
};
