import type { TraceMap, TraceTarget } from "../../constants/rastro";
import type { Region } from "./regioes";

const MAX_MISSES = 2;
const MIN_SAMPLES = 4;
const FIRST_REACH = 0.12;
const NEXT_REACH = 0.07;
const SIZE_PENALTY = 0.05;
const SPEED_REACH = 4;
const MERGED_RATIO = 1.35;
const MAX_GUESSES = 45;
const CENTER_WEIGHTS = [1, 2, 1];
const SIZE_WEIGHTS = [1, 2, 3, 2, 1];
const STRONG_SIGNAL = 0.35;
const LONG_TRACK = 15;
const LARGE_AREA = 0.02;

interface Point {
  index: number;
  centerX: number;
  centerY: number;
  width: number;
  height: number;
  area: number;
  strength: number;
  isGuess: boolean;
}

interface Track {
  points: Point[];
}

const toPoint = (
  { x, y, width, height, area, strength }: Region,
  index: number,
  frameWidth: number,
  frameHeight: number,
): Point => ({
  index,
  centerX: (x + width / 2) / frameWidth,
  centerY: (y + height / 2) / frameHeight,
  width: width / frameWidth,
  height: height / frameHeight,
  area: area / (frameWidth * frameHeight),
  strength,
  isGuess: false,
});

const predict = ({ points }: Track, index: number) => {
  const last = points[points.length - 1];
  const seen = points.filter(({ isGuess }) => !isGuess).slice(-SPEED_REACH);
  const newest = seen[seen.length - 1];
  const oldest = seen[0];
  if (newest === oldest) return { x: last.centerX, y: last.centerY };
  const amount = (index - last.index) / (newest.index - oldest.index);
  return {
    x: last.centerX + (newest.centerX - oldest.centerX) * amount,
    y: last.centerY + (newest.centerY - oldest.centerY) * amount,
  };
};

const getCost = (track: Track, point: Point, aspect: number) => {
  const last = track.points[track.points.length - 1];
  const target = predict(track, point.index);
  const base = track.points.length > 1 ? NEXT_REACH : FIRST_REACH;
  const size = Math.max(last.width, last.height, point.width, point.height);
  const distance = Math.hypot(
    (point.centerX - target.x) * Math.min(1, aspect),
    (point.centerY - target.y) * Math.min(1, 1 / aspect),
  );
  if (distance > base + size / 2) return Infinity;
  const ratio = Math.log(
    (point.width * point.height) / (last.width * last.height),
  );
  return distance + Math.abs(ratio) * SIZE_PENALTY;
};

const isInside = (
  { centerX, centerY, width, height }: Point,
  x: number,
  y: number,
) => Math.abs(x - centerX) <= width / 2 && Math.abs(y - centerY) <= height / 2;

const countGuesses = ({ points }: Track) => {
  const lastSeen = points.findLastIndex(({ isGuess }) => !isGuess);
  return points.length - 1 - lastSeen;
};

const getPredictedBox = ({
  last,
  target,
}: {
  last: Point;
  target: { x: number; y: number };
}) => ({
  centerX: target.x,
  centerY: target.y,
  width: last.width,
  height: last.height,
});

const splitPoint = (point: Point, active: Track[]): Point[] => {
  const hidden = active
    .filter(
      (track) =>
        track.points.length >= MIN_SAMPLES && countGuesses(track) < MAX_GUESSES,
    )
    .map((track) => ({
      last: track.points[track.points.length - 1],
      target: predict(track, point.index),
      guesses: countGuesses(track),
    }))
    .filter(
      ({ last, target }) =>
        isInside(point, target.x, target.y) &&
        last.width * last.height * MERGED_RATIO < point.width * point.height,
    );
  const separate = hidden.filter(
    ({ target, guesses }, position) =>
      !hidden.some(
        (other, index) =>
          index !== position &&
          isInside(
            { ...point, ...getPredictedBox(other) },
            target.x,
            target.y,
          ) &&
          (other.guesses < guesses ||
            (other.guesses === guesses && index < position)),
      ),
  );
  if (separate.length < 2) return [point];
  return separate.map(({ last, target }) => ({
    ...last,
    index: point.index,
    centerX: target.x,
    centerY: target.y,
    isGuess: true,
  }));
};

const matchPoints = (active: Track[], points: Point[], aspect: number) => {
  const pairs = active
    .flatMap((track) =>
      points.map((point) => ({
        track,
        point,
        cost: getCost(track, point, aspect),
      })),
    )
    .filter(({ cost }) => cost < Infinity)
    .sort((first, second) => first.cost - second.cost);
  const usedTracks = new Set<Track>();
  const usedPoints = new Set<Point>();
  pairs.forEach(({ track, point }) => {
    if (usedTracks.has(track) || usedPoints.has(point)) return;
    usedTracks.add(track);
    usedPoints.add(point);
    track.points.push(point);
  });
  return points.filter((point) => !usedPoints.has(point));
};

const fillGaps = (points: Point[]) =>
  points.flatMap((point, position) => {
    const next = points[position + 1];
    if (!next) return [point];
    const distance = next.index - point.index;
    return Array.from({ length: distance }, (_, offset): Point => {
      const amount = offset / distance;
      const blend = (from: number, to: number) => from + (to - from) * amount;
      return {
        index: point.index + offset,
        centerX: blend(point.centerX, next.centerX),
        centerY: blend(point.centerY, next.centerY),
        width: blend(point.width, next.width),
        height: blend(point.height, next.height),
        area: blend(point.area, next.area),
        strength: blend(point.strength, next.strength),
        isGuess: point.isGuess,
      };
    });
  });

export const smooth = (values: number[], weights: number[]) => {
  const reach = (weights.length - 1) / 2;
  return values.map((_, index) => {
    const limit = Math.min(reach, index, values.length - 1 - index);
    let total = 0;
    let weightTotal = 0;
    for (let offset = -limit; offset <= limit; offset += 1) {
      const weight = weights[offset + reach];
      total += values[index + offset] * weight;
      weightTotal += weight;
    }
    return total / weightTotal;
  });
};

const getAverage = (values: number[]) =>
  values.reduce((total, value) => total + value, 0) / values.length;

const getScore = (points: Point[]) => {
  const strength = getAverage(points.map((point) => point.strength));
  const area = getAverage(points.map((point) => point.area));
  return (
    0.45 * Math.min(1, strength / STRONG_SIGNAL) +
    0.25 * Math.min(1, points.length / LONG_TRACK) +
    0.3 * Math.min(1, Math.sqrt(area / LARGE_AREA))
  );
};

const createTargets = (points: Point[], id: number): TraceTarget[] => {
  const score = getScore(points);
  const centersX = smooth(
    points.map((point) => point.centerX),
    CENTER_WEIGHTS,
  );
  const centersY = smooth(
    points.map((point) => point.centerY),
    CENTER_WEIGHTS,
  );
  const widths = smooth(
    points.map((point) => point.width),
    SIZE_WEIGHTS,
  );
  const heights = smooth(
    points.map((point) => point.height),
    SIZE_WEIGHTS,
  );
  return points.map((point, index) => ({
    id,
    x: centersX[index] - widths[index] / 2,
    y: centersY[index] - heights[index] / 2,
    w: widths[index],
    h: heights[index],
    area: point.area,
    score,
  }));
};

export const trackRegions = (
  detections: Region[][],
  width: number,
  height: number,
  step: number,
): TraceMap => {
  const tracks: Track[] = [];
  let active: Track[] = [];

  detections.forEach((regions, index) => {
    const points = regions.flatMap((region) =>
      splitPoint(toPoint(region, index, width, height), active),
    );
    const newTracks = matchPoints(active, points, width / height).map(
      (point): Track => ({ points: [point] }),
    );
    tracks.push(...newTracks);
    active = [...active, ...newTracks].filter(
      ({ points: known }) =>
        index - known[known.length - 1].index < MAX_MISSES + 1,
    );
  });

  const samples = detections.map((_, index) => ({
    time: index * step,
    targets: [] as TraceTarget[],
  }));
  tracks
    .filter(({ points }) => points.length >= MIN_SAMPLES)
    .forEach(({ points }, position) => {
      const filled = fillGaps(points);
      createTargets(filled, position + 1).forEach((target, index) => {
        samples[filled[index].index].targets.push(target);
      });
    });
  return { step, samples };
};
