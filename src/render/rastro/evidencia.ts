import type { AutomaticDetection } from "../../constants/rastro";
import { estimateCamera, type CameraPath, type Shift } from "./camera";
import { CHANNELS, getLuma } from "./pixels";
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

interface Reference {
  pixels: Uint8Array;
  isKnown: Uint8Array;
  shift: Shift;
}

const BACKGROUND_SAMPLES = 21;
const STABILITY_SAMPLES = 12;
const MAX_CHANGED_SHARE = 0.3;
const MAX_CAMERA_RANGE = 0.35;
const HANDHELD_LAGS = [-32, -24, -16, -8, 8, 16, 24, 32];
const MIN_REFERENCES = 4;
const MOTION_REACH = 5;
const MIN_MOTION_SHARE = 0.06;
const LOCAL_RADIUS = 0.18;
const MAX_DARK = 150;
const MIN_LIGHT = 110;
const MAX_COVERAGE = 0.22;

const MOVEMENT_OPTIONS = {
  threshold: 24,
  reach: 2,
  mergeDistance: 1,
  maxSpan: 0.8,
  maxCoverage: MAX_COVERAGE,
};
const HANDHELD_OPTIONS = {
  ...MOVEMENT_OPTIONS,
  threshold: 32,
  mergeDistance: 2,
};
const TONE_OPTIONS = {
  threshold: 30,
  reach: 1,
  mergeDistance: -1,
  maxSpan: 0.8,
  maxCoverage: MAX_COVERAGE,
};

const pickEvenly = <T>(items: T[], count: number) =>
  items.length <= count
    ? items
    : Array.from(
        { length: count },
        (_, index) =>
          items[Math.round((index * (items.length - 1)) / (count - 1))],
      );

const createReference = (
  { frames, width, height }: PixelFrames,
  sources: { index: number; shift: Shift }[],
  minSources: number,
): Reference => {
  const pixels = new Uint8Array(frames[0].length);
  const isKnown = new Uint8Array(width * height);
  const values = new Uint8Array(sources.length);
  const offsets = new Int32Array(sources.length);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let count = 0;
      for (let source = 0; source < sources.length; source += 1) {
        const column = x + sources[source].shift.x;
        const row = y + sources[source].shift.y;
        const isInside =
          column >= 0 && column < width && row >= 0 && row < height;
        offsets[source] = isInside ? (row * width + column) * CHANNELS : -1;
        if (isInside) count += 1;
      }
      if (count < minSources) continue;
      const pixel = y * width + x;
      isKnown[pixel] = 1;
      for (let channel = 0; channel < CHANNELS; channel += 1) {
        let size = 0;
        for (let source = 0; source < sources.length; source += 1) {
          if (offsets[source] < 0) continue;
          const value =
            frames[sources[source].index][offsets[source] + channel];
          let position = size;
          while (position > 0 && values[position - 1] > value) {
            values[position] = values[position - 1];
            position -= 1;
          }
          values[position] = value;
          size += 1;
        }
        pixels[pixel * CHANNELS + channel] = values[Math.floor(size / 2)];
      }
    }
  }
  return { pixels, isKnown, shift: { x: 0, y: 0 } };
};

const getExposureShift = (
  frame: Uint8Array,
  { pixels, isKnown, shift }: Reference,
  width: number,
  height: number,
) => {
  const counts = new Uint32Array(511);
  let known = 0;
  for (let y = 0; y < height; y += 1) {
    const row = y + shift.y;
    if (row < 0 || row >= height) continue;
    for (let x = 0; x < width; x += 1) {
      const column = x + shift.x;
      if (column < 0 || column >= width) continue;
      const other = row * width + column;
      if (!isKnown[other]) continue;
      const green = (y * width + x) * CHANNELS + 1;
      counts[frame[green] - pixels[other * CHANNELS + 1] + 255] += 1;
      known += 1;
    }
  }
  let total = 0;
  for (let value = 0; value < counts.length; value += 1) {
    total += counts[value];
    if (total > known / 2) return value - 255;
  }
  return 0;
};

interface CompareOptions {
  threshold: number;
  tolerance: number;
  exposure: number;
  area?: Pick<Region, "x" | "y" | "width" | "height">;
}

const compareFrames = (
  frame: Uint8Array,
  reference: Reference,
  width: number,
  height: number,
  { threshold, tolerance, area, exposure }: CompareOptions,
) => {
  const { pixels, isKnown, shift } = reference;
  const evidence = new Uint8Array(width * height);

  const getDifference = (offset: number, column: number, row: number) => {
    if (column < 0 || column >= width || row < 0 || row >= height) return 0;
    const other = row * width + column;
    if (!isKnown[other]) return 0;
    const position = other * CHANNELS;
    return Math.max(
      Math.abs(frame[offset] - pixels[position] - exposure),
      Math.abs(frame[offset + 1] - pixels[position + 1] - exposure),
      Math.abs(frame[offset + 2] - pixels[position + 2] - exposure),
    );
  };

  const { x: left, y: top, ...size } = area ?? { x: 0, y: 0, width, height };
  for (let y = top; y < top + size.height; y += 1) {
    for (let x = left; x < left + size.width; x += 1) {
      const pixel = y * width + x;
      const offset = pixel * CHANNELS;
      const column = x + shift.x;
      const row = y + shift.y;
      let difference = getDifference(offset, column, row);
      for (
        let rowOffset = -tolerance;
        rowOffset <= tolerance && difference >= threshold;
        rowOffset += 1
      ) {
        for (
          let columnOffset = -tolerance;
          columnOffset <= tolerance && difference >= threshold;
          columnOffset += 1
        ) {
          difference = Math.min(
            difference,
            getDifference(offset, column + columnOffset, row + rowOffset),
          );
        }
      }
      evidence[pixel] = Math.min(255, difference);
    }
  }
  return evidence;
};

const createMotionCheck = (
  { frames, width, height }: PixelFrames,
  { align }: CameraPath,
) => {
  const isKnown = new Uint8Array(width * height).fill(1);
  const exposures = new Map<string, number>();

  const compare = (area: Region, index: number, other: number) => {
    const reference = {
      pixels: frames[other],
      isKnown,
      shift: align(index, other),
    };
    const key = `${index}-${other}`;
    const exposure =
      exposures.get(key) ??
      getExposureShift(frames[index], reference, width, height);
    exposures.set(key, exposure);
    return compareFrames(frames[index], reference, width, height, {
      threshold: MOVEMENT_OPTIONS.threshold,
      tolerance: 1,
      exposure,
      area,
    });
  };

  return (region: Region, index: number) => {
    const readings = [index - MOTION_REACH, index + MOTION_REACH]
      .filter((other) => frames[other])
      .map((other) => compare(region, index, other));
    let changed = 0;
    for (let row = region.y; row < region.y + region.height; row += 1) {
      for (let column = 0; column < region.width; column += 1) {
        const pixel = row * width + region.x + column;
        const hasChange = readings.some(
          (reading) => reading[pixel] >= MOVEMENT_OPTIONS.threshold,
        );
        if (hasChange) changed += 1;
      }
    }
    return changed >= region.area * MIN_MOTION_SHARE;
  };
};

const getChangedShare = (evidence: Uint8Array, threshold: number) => {
  let changed = 0;
  evidence.forEach((value) => {
    if (value >= threshold) changed += 1;
  });
  return changed / evidence.length;
};

const getRange = (values: number[]) => {
  const { min, max } = values.reduce(
    (range, value) => ({
      min: Math.min(range.min, value),
      max: Math.max(range.max, value),
    }),
    { min: 0, max: 0 },
  );
  return max - min;
};

const createStableReader = (
  input: PixelFrames,
  camera: CameraPath,
): EvidenceReader | null => {
  const { frames, width, height } = input;
  const { path, align } = camera;
  const range = {
    x: getRange(path.map(({ x }) => x)),
    y: getRange(path.map(({ y }) => y)),
  };
  if (
    range.x > width * MAX_CAMERA_RANGE ||
    range.y > height * MAX_CAMERA_RANGE
  ) {
    return null;
  }

  const middle = Math.floor(frames.length / 2);
  const indexes = frames.map((_, index) => index);
  const sources = pickEvenly(indexes, BACKGROUND_SAMPLES).map((index) => ({
    index,
    shift: align(middle, index),
  }));
  const background = createReference(
    input,
    sources,
    Math.ceil(sources.length / 3),
  );
  const tolerance = range.x > 0 || range.y > 0 ? 1 : 0;
  const read = (index: number) => {
    const reference = { ...background, shift: align(index, middle) };
    return compareFrames(frames[index], reference, width, height, {
      threshold: MOVEMENT_OPTIONS.threshold,
      tolerance,
      exposure: getExposureShift(frames[index], reference, width, height),
    });
  };
  const samples = pickEvenly(indexes, STABILITY_SAMPLES);
  const changedShare =
    samples.reduce(
      (total, index) =>
        total + getChangedShare(read(index), MOVEMENT_OPTIONS.threshold),
      0,
    ) / samples.length;
  if (changedShare > MAX_CHANGED_SHARE) return null;

  return {
    options: MOVEMENT_OPTIONS,
    read,
    isMoving: createMotionCheck(input, camera),
  };
};

const createHandheldReader = (
  input: PixelFrames,
  camera: CameraPath,
): EvidenceReader => {
  const { frames, width, height } = input;
  return {
    options: HANDHELD_OPTIONS,
    isMoving: createMotionCheck(input, camera),
    read: (index) => {
      const sources = HANDHELD_LAGS.map((lag) => index + lag)
        .filter((other) => frames[other])
        .map((other) => ({ index: other, shift: camera.align(index, other) }));
      if (sources.length < MIN_REFERENCES) {
        return new Uint8Array(width * height);
      }
      const reference = createReference(input, sources, MIN_REFERENCES);
      return compareFrames(frames[index], reference, width, height, {
        threshold: HANDHELD_OPTIONS.threshold,
        tolerance: 1,
        exposure: getExposureShift(frames[index], reference, width, height),
      });
    },
  };
};

const createMovementReader = (input: PixelFrames): EvidenceReader => {
  const camera = estimateCamera(input);
  return (
    createStableReader(input, camera) ?? createHandheldReader(input, camera)
  );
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
  detection: AutomaticDetection,
): EvidenceReader =>
  detection === "movimento"
    ? createMovementReader(frames)
    : createToneReader(frames, detection === "escuros");
