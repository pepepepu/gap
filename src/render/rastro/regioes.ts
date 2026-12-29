export interface Region {
  x: number;
  y: number;
  width: number;
  height: number;
  area: number;
  strength: number;
}

export interface RegionOptions {
  threshold: number;
  reach: number;
  mergeDistance: number;
  maxSpan: number;
  maxCoverage: number;
}

const MIN_AREA = 4;
const MIN_NEIGHBORS = 2;
const MAX_REGIONS = 40;

const createMask = (
  evidence: Uint8Array,
  width: number,
  height: number,
  threshold: number,
) => {
  const mask = new Uint8Array(evidence.length);
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const index = y * width + x;
      if (evidence[index] < threshold) continue;
      let neighbors = -1;
      for (let row = -width; row <= width; row += width) {
        for (let column = -1; column <= 1; column += 1) {
          if (evidence[index + row + column] >= threshold) neighbors += 1;
        }
      }
      if (neighbors >= MIN_NEIGHBORS) mask[index] = 1;
    }
  }
  return mask;
};

const expandMask = (
  mask: Uint8Array,
  width: number,
  height: number,
  reach: number,
) => {
  const rows = new Uint8Array(mask.length);
  const expanded = new Uint8Array(mask.length);
  for (let index = 0; index < mask.length; index += 1) {
    if (!mask[index]) continue;
    const column = index % width;
    const start = index - Math.min(reach, column);
    const end = index + Math.min(reach, width - 1 - column);
    rows.fill(1, start, end + 1);
  }
  for (let index = 0; index < rows.length; index += 1) {
    if (!rows[index]) continue;
    const row = Math.floor(index / width);
    const last = Math.min(height - 1, row + reach);
    for (let y = Math.max(0, row - reach); y <= last; y += 1) {
      expanded[y * width + (index % width)] = 1;
    }
  }
  return expanded;
};

const getDistance = (first: Region, second: Region) =>
  Math.max(
    first.x - (second.x + second.width),
    second.x - (first.x + first.width),
    first.y - (second.y + second.height),
    second.y - (first.y + first.height),
  );

const joinRegions = (first: Region, second: Region): Region => {
  const x = Math.min(first.x, second.x);
  const y = Math.min(first.y, second.y);
  const area = first.area + second.area;
  return {
    x,
    y,
    width: Math.max(first.x + first.width, second.x + second.width) - x,
    height: Math.max(first.y + first.height, second.y + second.height) - y,
    area,
    strength:
      (first.strength * first.area + second.strength * second.area) / area,
  };
};

const mergeRegions = (regions: Region[], distance: number, maxSize: number) => {
  const canJoin = (first: Region, second: Region) => {
    if (getDistance(first, second) > distance) return false;
    const { width, height } = joinRegions(first, second);
    return width * height <= maxSize;
  };
  const merged: Region[] = [];
  regions.forEach((region) => {
    let current = region;
    let index = merged.findIndex((other) => canJoin(current, other));
    while (index >= 0) {
      current = joinRegions(current, merged[index]);
      merged.splice(index, 1);
      index = merged.findIndex((other) => canJoin(current, other));
    }
    merged.push(current);
  });
  return merged;
};

export const findRegions = (
  evidence: Uint8Array,
  width: number,
  height: number,
  { threshold, reach, mergeDistance, maxSpan, maxCoverage }: RegionOptions,
): Region[] => {
  const mask = createMask(evidence, width, height, threshold);
  const pending = expandMask(mask, width, height, reach);
  const stack = new Int32Array(pending.length);
  const regions: Region[] = [];

  for (let origin = 0; origin < pending.length; origin += 1) {
    if (!pending[origin]) continue;
    let size = 1;
    let area = 0;
    let total = 0;
    let left = width;
    let right = -1;
    let top = height;
    let bottom = -1;
    stack[0] = origin;
    pending[origin] = 0;

    while (size > 0) {
      size -= 1;
      const index = stack[size];
      const x = index % width;
      const y = (index - x) / width;
      if (mask[index]) {
        area += 1;
        total += evidence[index];
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
      const neighbors = [
        x > 0 ? index - 1 : -1,
        x < width - 1 ? index + 1 : -1,
        index - width,
        index + width,
      ];
      for (const neighbor of neighbors) {
        if (neighbor < 0 || !pending[neighbor]) continue;
        pending[neighbor] = 0;
        stack[size] = neighbor;
        size += 1;
      }
    }

    if (area < MIN_AREA) continue;
    regions.push({
      x: left,
      y: top,
      width: right - left + 1,
      height: bottom - top + 1,
      area,
      strength: total / area / 255,
    });
  }

  const maxSize = maxCoverage * width * height;
  const isAllowed = (region: Region) =>
    region.width * region.height <= maxSize &&
    Math.max(region.width / width, region.height / height) <= maxSpan;

  return mergeRegions(regions.filter(isAllowed), mergeDistance, maxSize)
    .filter(isAllowed)
    .sort(
      (first, second) =>
        second.area * second.strength - first.area * first.strength,
    )
    .slice(0, MAX_REGIONS);
};
