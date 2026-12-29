import type { Detection } from "../../constants/rastro";
import type { Region, RegionOptions } from "./regioes";

export interface PixelFrames {
  width: number;
  height: number;
  frames: Uint8Array[];
}

export interface EvidenceReader {
  options: RegionOptions;
  read: (index: number) => Uint8Array;
  isMoving?: (region: Region, index: number) => boolean;
}

const CHANNELS = 3;
const BACKGROUND_SAMPLES = 21;
const STABILITY_SAMPLES = 12;
const MOVING_CAMERA_SHARE = 0.3;
const MAX_SHIFT = 12;
const FINE_SHIFT = 3;
const HANDHELD_LAGS = [-32, -24, -16, -8, 8, 16, 24, 32];
const MIN_REFERENCES = 4;
const MOTION_REACH = 5;
const MIN_MOTION_SHARE = 0.06;
const LOCAL_RADIUS = 0.18;
const MAX_DARK = 150;
const MIN_LIGHT = 110;

const MOVEMENT_OPTIONS = {
  threshold: 24,
  reach: 2,
  mergeDistance: 1,
  maxSpan: 1,
};
const HANDHELD_OPTIONS = {
  threshold: 40,
  reach: 2,
  mergeDistance: 2,
  maxSpan: 1,
};
const TONE_OPTIONS = {
  threshold: 30,
  reach: 1,
  mergeDistance: -1,
  maxSpan: 0.8,
};

export const copyPixels = (data: Uint8ClampedArray) => {
  const pixels = new Uint8Array((data.length / 4) * CHANNELS);
  for (let from = 0, to = 0; from < data.length; from += 4, to += CHANNELS) {
    pixels[to] = data[from];
    pixels[to + 1] = data[from + 1];
    pixels[to + 2] = data[from + 2];
  }
  return pixels;
};

const getLuma = (pixels: Uint8Array) => {
  const luma = new Uint8Array(pixels.length / CHANNELS);
  for (let index = 0; index < luma.length; index += 1) {
    const offset = index * CHANNELS;
    luma[index] =
      (pixels[offset] * 77 +
        pixels[offset + 1] * 150 +
        pixels[offset + 2] * 29) >>
      8;
  }
  return luma;
};

const pickEvenly = <T>(items: T[], count: number) =>
  items.length <= count
    ? items
    : Array.from(
        { length: count },
        (_, index) =>
          items[Math.round((index * (items.length - 1)) / (count - 1))],
      );

const createBackground = (frames: Uint8Array[]) => {
  const samples = pickEvenly(frames, BACKGROUND_SAMPLES);
  const background = new Uint8Array(frames[0].length);
  const values = new Uint8Array(samples.length);
  const middle = Math.floor(samples.length / 2);
  for (let index = 0; index < background.length; index += 1) {
    for (let sample = 0; sample < samples.length; sample += 1) {
      const value = samples[sample][index];
      let position = sample;
      while (position > 0 && values[position - 1] > value) {
        values[position] = values[position - 1];
        position -= 1;
      }
      values[position] = value;
    }
    background[index] = values[middle];
  }
  return background;
};

const getMedianShift = (frame: Uint8Array, background: Uint8Array) => {
  const counts = new Uint32Array(511);
  for (let index = 1; index < frame.length; index += CHANNELS) {
    counts[frame[index] - background[index] + 255] += 1;
  }
  const middle = frame.length / CHANNELS / 2;
  let total = 0;
  for (let value = 0; value < counts.length; value += 1) {
    total += counts[value];
    if (total >= middle) return value - 255;
  }
  return 0;
};

const compareWithBackground = (frame: Uint8Array, background: Uint8Array) => {
  const shift = getMedianShift(frame, background);
  const evidence = new Uint8Array(frame.length / CHANNELS);
  for (let index = 0; index < evidence.length; index += 1) {
    const offset = index * CHANNELS;
    evidence[index] = Math.min(
      255,
      Math.max(
        Math.abs(frame[offset] - background[offset] - shift),
        Math.abs(frame[offset + 1] - background[offset + 1] - shift),
        Math.abs(frame[offset + 2] - background[offset + 2] - shift),
      ),
    );
  }
  return evidence;
};

const getProfiles = (luma: Uint8Array, width: number, height: number) => {
  const columns = new Float32Array(width);
  const rows = new Float32Array(height);
  for (let index = 0; index < luma.length; index += 1) {
    const column = index % width;
    columns[column] += luma[index] / height;
    rows[(index - column) / width] += luma[index] / width;
  }
  return { columns, rows };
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
    cost = cost / (end - start) + Math.abs(shift - center) * 0.01;
    if (cost < bestCost) {
      bestCost = cost;
      best = shift;
    }
  }
  return best;
};

type Profiles = ReturnType<typeof getProfiles>;

const createAligner = (profiles: Profiles[]) => {
  const path = [{ x: 0, y: 0 }];
  profiles.slice(1).forEach((profile, index) => {
    const previous = profiles[index];
    path.push({
      x:
        path[index].x +
        findShift(previous.columns, profile.columns, 0, MAX_SHIFT),
      y: path[index].y + findShift(previous.rows, profile.rows, 0, MAX_SHIFT),
    });
  });
  return (from: number, to: number) => ({
    x: findShift(
      profiles[from].columns,
      profiles[to].columns,
      path[to].x - path[from].x,
      FINE_SHIFT,
    ),
    y: findShift(
      profiles[from].rows,
      profiles[to].rows,
      path[to].y - path[from].y,
      FINE_SHIFT,
    ),
  });
};

const createHandheldReader = ({ frames, width, height }: PixelFrames) => {
  const align = createAligner(
    frames.map((frame) => getProfiles(getLuma(frame), width, height)),
  );
  const values = new Uint8Array(HANDHELD_LAGS.length);

  return (index: number) => {
    const evidence = new Uint8Array(width * height);
    const current = frames[index];
    const references = HANDHELD_LAGS.map((lag) => index + lag)
      .filter((other) => other >= 0 && other < frames.length)
      .map((other) => ({ frame: frames[other], ...align(index, other) }));

    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const visible = references.filter(
          (reference) =>
            x + reference.x >= 0 &&
            x + reference.x < width &&
            y + reference.y >= 0 &&
            y + reference.y < height,
        );
        if (visible.length < MIN_REFERENCES) continue;
        const pixel = y * width + x;
        for (let channel = 0; channel < CHANNELS; channel += 1) {
          visible.forEach((reference, position) => {
            const row = (y + reference.y) * width;
            values[position] =
              reference.frame[(row + x + reference.x) * CHANNELS + channel];
          });
          const sorted = values.subarray(0, visible.length).sort();
          const middle = sorted[Math.floor(visible.length / 2)];
          evidence[pixel] = Math.max(
            evidence[pixel],
            Math.abs(current[pixel * CHANNELS + channel] - middle),
          );
        }
      }
    }
    return evidence;
  };
};

const createMotionCheck =
  ({ frames, width }: PixelFrames) =>
  ({ x, y, width: columns, height: rows, area }: Region, index: number) => {
    const current = frames[index];
    const references = [index - MOTION_REACH, index + MOTION_REACH].flatMap(
      (position) => (frames[position] ? [frames[position]] : []),
    );
    let changed = 0;
    for (let row = y; row < y + rows; row += 1) {
      for (let column = x; column < x + columns; column += 1) {
        const offset = (row * width + column) * CHANNELS;
        const hasChange = references.some(
          (reference) =>
            Math.max(
              Math.abs(current[offset] - reference[offset]),
              Math.abs(current[offset + 1] - reference[offset + 1]),
              Math.abs(current[offset + 2] - reference[offset + 2]),
            ) >= MOVEMENT_OPTIONS.threshold,
        );
        if (hasChange) changed += 1;
      }
    }
    return changed >= area * MIN_MOTION_SHARE;
  };

const getChangedShare = (evidence: Uint8Array, threshold: number) => {
  let changed = 0;
  evidence.forEach((value) => {
    if (value >= threshold) changed += 1;
  });
  return changed / evidence.length;
};

const createMovementReader = (input: PixelFrames): EvidenceReader => {
  const { frames } = input;
  const background = createBackground(frames);
  const samples = pickEvenly(frames, STABILITY_SAMPLES);
  const changedShare =
    samples.reduce(
      (total, frame) =>
        total +
        getChangedShare(
          compareWithBackground(frame, background),
          MOVEMENT_OPTIONS.threshold,
        ),
      0,
    ) / samples.length;

  if (changedShare > MOVING_CAMERA_SHARE) {
    return {
      options: HANDHELD_OPTIONS,
      read: createHandheldReader(input),
    };
  }
  return {
    options: MOVEMENT_OPTIONS,
    read: (index) => compareWithBackground(frames[index], background),
    isMoving: createMotionCheck(input),
  };
};

const createIntegral = (luma: Uint8Array, width: number, height: number) => {
  const stride = width + 1;
  const integral = new Uint32Array(stride * (height + 1));
  for (let y = 0; y < height; y += 1) {
    let row = 0;
    for (let x = 0; x < width; x += 1) {
      row += luma[y * width + x];
      integral[(y + 1) * stride + x + 1] = integral[y * stride + x + 1] + row;
    }
  }
  return integral;
};

const createToneReader = (
  { frames, width, height }: PixelFrames,
  isDark: boolean,
): EvidenceReader => {
  const radius = Math.round(Math.max(width, height) * LOCAL_RADIUS);
  const stride = width + 1;
  return {
    options: TONE_OPTIONS,
    read: (index) => {
      const luma = getLuma(frames[index]);
      const integral = createIntegral(luma, width, height);
      const evidence = new Uint8Array(luma.length);
      for (let y = 0; y < height; y += 1) {
        const top = Math.max(0, y - radius) * stride;
        const bottom = Math.min(height, y + radius + 1) * stride;
        for (let x = 0; x < width; x += 1) {
          const left = Math.max(0, x - radius);
          const right = Math.min(width, x + radius + 1);
          const count = ((bottom - top) / stride) * (right - left);
          const mean =
            (integral[bottom + right] -
              integral[bottom + left] -
              integral[top + right] +
              integral[top + left]) /
            count;
          const value = luma[y * width + x];
          const isCandidate = isDark ? value <= MAX_DARK : value >= MIN_LIGHT;
          if (!isCandidate) continue;
          evidence[y * width + x] = Math.max(
            0,
            isDark ? mean - value : value - mean,
          );
        }
      }
      return evidence;
    },
  };
};

export const createEvidenceReader = (
  frames: PixelFrames,
  detection: Detection,
): EvidenceReader =>
  detection === "movimento"
    ? createMovementReader(frames)
    : createToneReader(frames, detection === "escuros");
