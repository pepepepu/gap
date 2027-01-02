import type {
  SourceFrame,
  TraceMap,
  TraceScene,
  TraceTarget,
} from "../../constants/rastro";
import type { Area } from "../geometria";

const MAX_THRESHOLD = 0.85;

export interface PlacedTarget {
  id: number;
  order: number;
  score: number;
  area: Area;
}

export const getMinScore = (sensitivity: number) =>
  MAX_THRESHOLD * (1 - sensitivity / 100);

const blendTargets = (
  from: TraceTarget,
  to: TraceTarget,
  amount: number,
): TraceTarget => {
  const blend = (first: number, second: number) =>
    first + (second - first) * amount;
  return {
    id: from.id,
    x: blend(from.x, to.x),
    y: blend(from.y, to.y),
    w: blend(from.w, to.w),
    h: blend(from.h, to.h),
    area: blend(from.area, to.area),
    score: blend(from.score, to.score),
  };
};

export const getTargetsAt = (
  { step, samples }: TraceMap,
  timeMs: number,
): TraceTarget[] => {
  const end = samples.length * step;
  if (samples.length === 0 || timeMs < 0 || timeMs >= end) return [];

  const position = timeMs / step;
  const index = Math.min(samples.length - 1, Math.floor(position));
  const amount = position - index;
  const next = samples[index + 1]?.targets ?? [];
  return samples[index].targets.map((target) => {
    const following = next.find(({ id }) => id === target.id);
    return following ? blendTargets(target, following, amount) : target;
  });
};

export const getCoverArea = (
  source: SourceFrame,
  page: { width: number; height: number },
): Area => {
  const scale = Math.max(
    page.width / source.width,
    page.height / source.height,
  );
  const width = source.width * scale;
  const height = source.height * scale;
  return {
    x: (page.width - width) / 2,
    y: Math.min(
      0,
      Math.max(
        page.height - height,
        page.height / 2 - height * (source.focusY ?? 0.5),
      ),
    ),
    width,
    height,
  };
};

export const toSourcePoint = (
  point: { x: number; y: number },
  source: SourceFrame,
  page: { width: number; height: number },
) => {
  const cover = getCoverArea(source, page);
  return {
    x: Math.min(1, Math.max(0, (point.x - cover.x) / cover.width)),
    y: Math.min(1, Math.max(0, (point.y - cover.y) / cover.height)),
  };
};

const orders = new WeakMap<TraceMap, Map<string, Map<number, number>>>();

const getOrders = (map: TraceMap, sensitivity: number) => {
  const known = orders.get(map) ?? new Map<string, Map<number, number>>();
  orders.set(map, known);
  const key = String(sensitivity);
  const saved = known.get(key);
  if (saved) return saved;

  const minScore = getMinScore(sensitivity);
  const ids = new Set<number>();
  map.samples.forEach(({ targets }) =>
    targets.forEach(({ id, score }) => {
      if (score >= minScore) ids.add(id);
    }),
  );
  const created = new Map(
    [...ids].sort((a, b) => a - b).map((id, order) => [id, order]),
  );
  known.set(key, created);
  return created;
};

export const hasVisibleTargets = (map: TraceMap, sensitivity: number) =>
  getOrders(map, sensitivity).size > 0;

export const placeTargets = (
  map: TraceMap,
  timeMs: number,
  { sensitivity, maxTargets }: Pick<TraceScene, "sensitivity" | "maxTargets">,
  cover: Area,
  page: { width: number; height: number },
): PlacedTarget[] => {
  const order = getOrders(map, sensitivity);
  const { hasFixedOrder } = map;
  return getTargetsAt(map, timeMs)
    .filter(({ id }) => order.has(id))
    .map((target) => ({
      id: target.id,
      order: hasFixedOrder ? target.id - 1 : (order.get(target.id) ?? 0),
      score: target.score,
      area: {
        x: cover.x + target.x * cover.width,
        y: cover.y + target.y * cover.height,
        width: target.w * cover.width,
        height: target.h * cover.height,
      },
    }))
    .filter(({ area }) => {
      const centerX = area.x + area.width / 2;
      const centerY = area.y + area.height / 2;
      return (
        centerX >= 0 &&
        centerX <= page.width &&
        centerY >= 0 &&
        centerY <= page.height
      );
    })
    .sort((a, b) => b.score - a.score || a.id - b.id)
    .slice(0, hasFixedOrder ? undefined : maxTargets)
    .sort((a, b) => a.id - b.id);
};
