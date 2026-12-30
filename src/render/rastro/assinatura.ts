import { CHANNELS, getMedian, getPixelLuma } from "./pixels";
import { findRegions } from "./regioes";

export interface TargetBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FrameView {
  pixels: Uint8Array;
  width: number;
  height: number;
  brightness: number;
}

export interface Signature {
  likelihood: Float32Array;
  brightness: number;
  template: Float32Array;
  edges: Float32Array;
  recentTemplate: Float32Array;
  colorContrast: number;
  colorWeight: number;
}

const HUE_BINS = 16;
const SATURATION_BINS = 4;
const VALUE_BINS = 8;
const COLOR_BINS = HUE_BINS * SATURATION_BINS;
const BIN_COUNT = COLOR_BINS + VALUE_BINS;
const MIN_SATURATION = 0.16;
const MIN_VALUE = 36;
const MIN_BOX = 5;
const SEED_REACH = 1.3;
const RING_SHARE = 0.18;
const MIN_COLOR_SHARE = 0.03;
const MAX_MAIN_COLORS = 6;
const SEED_LEVELS = [1, 1.7, 2.8];
const SEED_CONTRAST = 26;
const SEED_SPREAD = 3;
const SEED_FALLOFF = 0.7;
const RING_SCALE = 2.4;
const MIN_DISTINCT = 0.2;
const LIKELIHOOD_FLOOR = 0.02;
const TEMPLATE_SIDE = 18;
const TEMPLATE_SCALE = 1.25;
const MIN_DEVIATION = 2.5;
const COLOR_WEIGHT_RANGE = { min: 0.2, max: 0.75 };
const TEMPLATE_RATE = 0.06;
const EDGE_WEIGHT = 0.3;
const GAIN_RANGE = { min: 0.6, max: 1.6 };

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export const getBrightness = (pixels: Uint8Array) => {
  const counts = new Uint32Array(256);
  for (let offset = 0; offset < pixels.length; offset += CHANNELS) {
    counts[getPixelLuma(pixels, offset)] += 1;
  }
  let remaining = pixels.length / CHANNELS / 2;
  let level = 0;
  while (level < 255 && remaining > counts[level]) {
    remaining -= counts[level];
    level += 1;
  }
  return Math.max(16, level);
};

const getColorBin = (pixels: Uint8Array, offset: number, gain: number) => {
  const red = pixels[offset];
  const green = pixels[offset + 1];
  const blue = pixels[offset + 2];
  const max = Math.max(red, green, blue);
  const range = max - Math.min(red, green, blue);
  const saturation = max === 0 ? 0 : range / max;
  if (saturation < MIN_SATURATION || max < MIN_VALUE) {
    const value = Math.min(255, max * gain);
    return COLOR_BINS + Math.min(VALUE_BINS - 1, Math.floor(value / 32));
  }

  let hue = 4 + (red - green) / range;
  if (max === red) hue = ((green - blue) / range + 6) % 6;
  else if (max === green) hue = 2 + (blue - red) / range;
  const hueBin = Math.floor((hue / 6) * HUE_BINS) % HUE_BINS;
  const level = (saturation - MIN_SATURATION) / (1 - MIN_SATURATION);
  const saturationBin = Math.min(
    SATURATION_BINS - 1,
    Math.floor(level * SATURATION_BINS),
  );
  return hueBin * SATURATION_BINS + saturationBin;
};

const softenBins = (bins: Float32Array) => {
  const softened = new Float32Array(BIN_COUNT);
  for (let hue = 0; hue < HUE_BINS; hue += 1) {
    const previous = (hue + HUE_BINS - 1) % HUE_BINS;
    const next = (hue + 1) % HUE_BINS;
    for (let level = 0; level < SATURATION_BINS; level += 1) {
      const at = (column: number, row: number) =>
        bins[column * SATURATION_BINS + clamp(row, 0, SATURATION_BINS - 1)];
      softened[hue * SATURATION_BINS + level] =
        at(hue, level) * 0.5 +
        (at(previous, level) + at(next, level)) * 0.125 +
        (at(hue, level - 1) + at(hue, level + 1)) * 0.125;
    }
  }
  for (let value = 0; value < VALUE_BINS; value += 1) {
    const at = (position: number) =>
      bins[COLOR_BINS + clamp(position, 0, VALUE_BINS - 1)];
    softened[COLOR_BINS + value] =
      at(value) * 0.6 + (at(value - 1) + at(value + 1)) * 0.2;
  }
  return softened;
};

const normalize = (bins: Float32Array) => {
  const total = bins.reduce((sum, value) => sum + value, 0) || 1;
  return bins.map((value) => value / total);
};

interface Bounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const getBounds = (
  { x, y, width, height }: TargetBox,
  scale: number,
  frame: FrameView,
): Bounds => ({
  left: clamp(Math.round(x - (width * scale) / 2), 0, frame.width),
  top: clamp(Math.round(y - (height * scale) / 2), 0, frame.height),
  right: clamp(Math.round(x + (width * scale) / 2), 0, frame.width),
  bottom: clamp(Math.round(y + (height * scale) / 2), 0, frame.height),
});

const getMainColors = (pixels: Uint8Array, offsets: number[]) => {
  const groups = new Map<number, number[]>();
  offsets.forEach((offset) => {
    const [red, green, blue] = pixels.subarray(offset, offset + CHANNELS);
    const key = ((red >> 5) << 6) | ((green >> 5) << 3) | (blue >> 5);
    const group = groups.get(key) ?? [0, 0, 0, 0];
    group[0] += red;
    group[1] += green;
    group[2] += blue;
    group[3] += 1;
    groups.set(key, group);
  });
  const all = [...groups.values()].sort((a, b) => b[3] - a[3]);
  return all
    .filter(
      (group, index) =>
        index === 0 || group[3] >= offsets.length * MIN_COLOR_SHARE,
    )
    .slice(0, MAX_MAIN_COLORS)
    .map(([red, green, blue, count]) => [
      red / count,
      green / count,
      blue / count,
    ]);
};

const getColorDistance = (
  pixels: Uint8Array,
  offset: number,
  colors: number[][],
) => {
  let best = 255;
  colors.forEach((from, index) => {
    for (let other = index; other < colors.length; other += 1) {
      const to = colors[other];
      let along = 0;
      let length = 0;
      for (let channel = 0; channel < CHANNELS; channel += 1) {
        const direction = to[channel] - from[channel];
        along += (pixels[offset + channel] - from[channel]) * direction;
        length += direction ** 2;
      }
      const amount = length === 0 ? 0 : clamp(along / length, 0, 1);
      let distance = 0;
      for (let channel = 0; channel < CHANNELS; channel += 1) {
        const mixed = from[channel] + (to[channel] - from[channel]) * amount;
        distance = Math.max(
          distance,
          Math.abs(pixels[offset + channel] - mixed),
        );
      }
      best = Math.min(best, distance);
    }
  });
  return best;
};

export const findSeedBox = (
  frame: FrameView,
  x: number,
  y: number,
  windowSize: number,
): TargetBox => {
  const fallback = { x, y, width: windowSize, height: windowSize };
  const { left, top, right, bottom } = getBounds(
    fallback,
    SEED_REACH * 2,
    frame,
  );
  const columns = right - left;
  const rows = bottom - top;
  if (columns < MIN_BOX || rows < MIN_BOX) {
    return fallback;
  }

  const ringX = Math.max(1, Math.round(columns * RING_SHARE));
  const ringY = Math.max(1, Math.round(rows * RING_SHARE));
  const isRing = (column: number, row: number) =>
    column < ringX ||
    column >= columns - ringX ||
    row < ringY ||
    row >= rows - ringY;
  const ring: number[] = [];
  const getOffset = (column: number, row: number) =>
    ((top + row) * frame.width + left + column) * CHANNELS;
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      if (!isRing(column, row)) continue;
      ring.push(getOffset(column, row));
    }
  }
  const surround = getMainColors(frame.pixels, ring);
  const evidence = new Uint8Array(columns * rows);
  const ringEvidence: number[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const offset = getOffset(column, row);
      const difference = getColorDistance(frame.pixels, offset, surround);
      evidence[row * columns + column] = difference;
      if (isRing(column, row)) ringEvidence.push(difference);
    }
  }

  const baseThreshold = Math.max(
    SEED_CONTRAST,
    getMedian(ringEvidence) * SEED_SPREAD,
  );
  const regions = SEED_LEVELS.flatMap((level) =>
    findRegions(evidence, columns, rows, {
      threshold: Math.min(200, baseThreshold * level),
      reach: 1,
      mergeDistance: 0,
      maxSpan: 0.85,
      maxCoverage: 0.55,
    }),
  );
  const candidates = regions
    .map((region) => {
      const distance = Math.hypot(
        Math.max(0, left + region.x - x, x - (left + region.x + region.width)),
        Math.max(0, top + region.y - y, y - (top + region.y + region.height)),
      );
      const falloff = Math.exp(
        -((distance / (windowSize * SEED_FALLOFF)) ** 2),
      );
      return {
        region,
        score:
          region.strength *
          Math.sqrt(region.area) *
          (region.area / (region.width * region.height)) *
          falloff,
      };
    })
    .sort((first, second) => second.score - first.score);
  const best = candidates[0]?.region;
  if (!best) return fallback;
  return {
    x: left + best.x + best.width / 2,
    y: top + best.y + best.height / 2,
    width: Math.max(MIN_BOX, best.width),
    height: Math.max(MIN_BOX, best.height),
  };
};

const readTemplate = (
  { pixels, width, height }: FrameView,
  box: TargetBox,
  template: Float32Array,
) => {
  const stepX = (box.width * TEMPLATE_SCALE) / TEMPLATE_SIDE;
  const stepY = (box.height * TEMPLATE_SCALE) / TEMPLATE_SIDE;
  const startX = box.x - (stepX * (TEMPLATE_SIDE - 1)) / 2;
  const startY = box.y - (stepY * (TEMPLATE_SIDE - 1)) / 2;
  let total = 0;
  for (let row = 0; row < TEMPLATE_SIDE; row += 1) {
    const y = clamp(Math.floor(startY + row * stepY), 0, height - 1);
    for (let column = 0; column < TEMPLATE_SIDE; column += 1) {
      const x = clamp(Math.floor(startX + column * stepX), 0, width - 1);
      const value = getPixelLuma(pixels, (y * width + x) * CHANNELS);
      template[row * TEMPLATE_SIDE + column] = value;
      total += value;
    }
  }
  const average = total / template.length;
  let energy = 0;
  for (let index = 0; index < template.length; index += 1) {
    template[index] -= average;
    energy += template[index] ** 2;
  }
  const deviation = Math.sqrt(energy / template.length);
  if (deviation < MIN_DEVIATION) {
    template.fill(0);
    return template;
  }
  const scale = 1 / Math.sqrt(energy);
  for (let index = 0; index < template.length; index += 1) {
    template[index] *= scale;
  }
  return template;
};

const scratch = new Float32Array(TEMPLATE_SIDE ** 2);
const edgeScratch = new Float32Array(TEMPLATE_SIDE ** 2);

const readEdges = (template: Float32Array, edges: Float32Array) => {
  let total = 0;
  const last = TEMPLATE_SIDE - 1;
  edges.fill(0);
  for (let row = 1; row < last; row += 1) {
    for (let column = 1; column < last; column += 1) {
      const index = row * TEMPLATE_SIDE + column;
      const above = index - TEMPLATE_SIDE;
      const below = index + TEMPLATE_SIDE;
      const across =
        template[above + 1] +
        template[index + 1] * 2 +
        template[below + 1] -
        template[above - 1] -
        template[index - 1] * 2 -
        template[below - 1];
      const down =
        template[below - 1] +
        template[below] * 2 +
        template[below + 1] -
        template[above - 1] -
        template[above] * 2 -
        template[above + 1];
      const strength = Math.sqrt(across * across + down * down);
      edges[index] = strength;
      total += strength;
    }
  }
  const average = total / (last - 1) ** 2;
  let energy = 0;
  for (let row = 1; row < last; row += 1) {
    for (let column = 1; column < last; column += 1) {
      const index = row * TEMPLATE_SIDE + column;
      edges[index] -= average;
      energy += edges[index] ** 2;
    }
  }
  if (energy === 0) return edges;
  const scale = 1 / Math.sqrt(energy);
  for (let index = 0; index < edges.length; index += 1) edges[index] *= scale;
  return edges;
};

const correlate = (first: Float32Array, second: Float32Array) => {
  let total = 0;
  for (let index = 0; index < first.length; index += 1) {
    total += first[index] * second[index];
  }
  return total;
};

export const compareTemplate = (
  { template, edges, recentTemplate }: Signature,
  frame: FrameView,
  box: TargetBox,
  isStrict: boolean,
) => {
  const current = readTemplate(frame, box, scratch);
  const original = correlate(template, current);
  const luminance = isStrict
    ? original
    : Math.max(original, correlate(recentTemplate, current));
  const outline = correlate(edges, readEdges(current, edgeScratch));
  return luminance * (1 - EDGE_WEIGHT) + outline * EDGE_WEIGHT;
};

export const learnTemplate = (
  signature: Signature,
  frame: FrameView,
  box: TargetBox,
) => {
  const current = readTemplate(frame, box, scratch);
  const { recentTemplate } = signature;
  let energy = 0;
  for (let index = 0; index < recentTemplate.length; index += 1) {
    recentTemplate[index] =
      recentTemplate[index] * (1 - TEMPLATE_RATE) +
      current[index] * TEMPLATE_RATE;
    energy += recentTemplate[index] ** 2;
  }
  if (energy === 0) return;
  const scale = 1 / Math.sqrt(energy);
  for (let index = 0; index < recentTemplate.length; index += 1) {
    recentTemplate[index] *= scale;
  }
};

export interface ColorMap {
  getContrast: (box: TargetBox) => number;
  getShape: (box: TargetBox) => TargetBox | null;
}

const SHAPE_SCALE = 1.7;
const SHAPE_LIKELIHOOD = 0.6;
const BOX_DEVIATION = Math.sqrt(12);

export const createColorMap = (
  { likelihood, brightness }: Pick<Signature, "likelihood" | "brightness">,
  frame: FrameView,
  area: TargetBox,
): ColorMap => {
  const { left, top, right, bottom } = getBounds(area, 1, frame);
  const columns = right - left;
  const rows = bottom - top;
  const stride = columns + 1;
  const gain = clamp(
    brightness / frame.brightness,
    GAIN_RANGE.min,
    GAIN_RANGE.max,
  );
  const values = new Float32Array(Math.max(0, columns * rows));
  const integral = new Float64Array(stride * (rows + 1));
  for (let row = 0; row < rows; row += 1) {
    let total = 0;
    for (let column = 0; column < columns; column += 1) {
      const offset = ((top + row) * frame.width + left + column) * CHANNELS;
      const value = likelihood[getColorBin(frame.pixels, offset, gain)];
      values[row * columns + column] = value;
      total += value;
      integral[(row + 1) * stride + column + 1] =
        integral[row * stride + column + 1] + total;
    }
  }

  const getSum = (box: TargetBox, scale: number) => {
    const bounds = getBounds(box, scale, frame);
    const fromX = clamp(bounds.left - left, 0, columns);
    const toX = clamp(bounds.right - left, 0, columns);
    const fromY = clamp(bounds.top - top, 0, rows);
    const toY = clamp(bounds.bottom - top, 0, rows);
    return {
      total:
        integral[toY * stride + toX] -
        integral[toY * stride + fromX] -
        integral[fromY * stride + toX] +
        integral[fromY * stride + fromX],
      area: (toX - fromX) * (toY - fromY),
    };
  };

  return {
    getContrast: (box) => {
      const inner = getSum(box, 1);
      const outer = getSum(box, RING_SCALE);
      const fullArea = Math.max(1, Math.round(box.width * box.height));
      const ringArea = Math.max(1, outer.area - inner.area);
      return (
        inner.total / Math.max(fullArea, inner.area) -
        (outer.total - inner.total) / ringArea
      );
    },
    getShape: (box) => {
      const bounds = getBounds(box, SHAPE_SCALE, frame);
      let weight = 0;
      let sumX = 0;
      let sumY = 0;
      let squareX = 0;
      let squareY = 0;
      for (let y = bounds.top; y < bounds.bottom; y += 1) {
        for (let x = bounds.left; x < bounds.right; x += 1) {
          const column = x - left;
          const row = y - top;
          if (column < 0 || column >= columns || row < 0 || row >= rows) {
            continue;
          }
          const value = values[row * columns + column] - SHAPE_LIKELIHOOD;
          if (value <= 0) continue;
          weight += value;
          sumX += (x + 0.5) * value;
          sumY += (y + 0.5) * value;
          squareX += (x + 0.5) ** 2 * value;
          squareY += (y + 0.5) ** 2 * value;
        }
      }
      if (weight < 1) return null;
      const x = sumX / weight;
      const y = sumY / weight;
      return {
        x,
        y,
        width: Math.sqrt(Math.max(0, squareX / weight - x * x)) * BOX_DEVIATION,
        height:
          Math.sqrt(Math.max(0, squareY / weight - y * y)) * BOX_DEVIATION,
      };
    },
  };
};

export const createSignature = (
  frame: FrameView,
  box: TargetBox,
): Signature => {
  const inner = getBounds(box, 1, frame);
  const outer = getBounds(box, RING_SCALE, frame);
  const innerOffsets: number[] = [];
  const ringOffsets: number[] = [];
  for (let y = outer.top; y < outer.bottom; y += 1) {
    for (let x = outer.left; x < outer.right; x += 1) {
      const isInner =
        x >= inner.left &&
        x < inner.right &&
        y >= inner.top &&
        y < inner.bottom;
      const offset = (y * frame.width + x) * CHANNELS;
      (isInner ? innerOffsets : ringOffsets).push(offset);
    }
  }
  const surroundColors = getMainColors(frame.pixels, ringOffsets);
  const distinct = innerOffsets.filter(
    (offset) =>
      getColorDistance(frame.pixels, offset, surroundColors) >= SEED_CONTRAST,
  );
  const hasOutline = distinct.length >= innerOffsets.length * MIN_DISTINCT;
  const countBins = (offsets: number[]) => {
    const bins = new Float32Array(BIN_COUNT);
    offsets.forEach((offset) => {
      bins[getColorBin(frame.pixels, offset, 1)] += 1;
    });
    return bins;
  };
  const target = countBins(hasOutline ? distinct : innerOffsets);
  const surround = countBins(ringOffsets);
  const targetShare = softenBins(normalize(target));
  const surroundShare = softenBins(normalize(surround));
  const likelihood = targetShare.map(
    (value, index) => value / (value + surroundShare[index] + LIKELIHOOD_FLOOR),
  );
  const template = readTemplate(
    frame,
    box,
    new Float32Array(TEMPLATE_SIDE ** 2),
  );
  const { brightness } = frame;
  const colorContrast = Math.max(
    0.05,
    createColorMap({ likelihood, brightness }, frame, {
      ...box,
      width: box.width * RING_SCALE,
      height: box.height * RING_SCALE,
    }).getContrast(box),
  );
  return {
    likelihood,
    brightness,
    template,
    edges: readEdges(template, new Float32Array(TEMPLATE_SIDE ** 2)),
    recentTemplate: template.slice(),
    colorContrast,
    colorWeight: clamp(
      colorContrast,
      COLOR_WEIGHT_RANGE.min,
      COLOR_WEIGHT_RANGE.max,
    ),
  };
};
