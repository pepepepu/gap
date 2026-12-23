import { SHAPE_POINTS, type Composition } from "../constants/composicao";
import { getCutoutCenter, type Area, type Point } from "./geometria";

const isInsidePolygon = (point: Point, vertices: Point[]) =>
  vertices.reduce((isInside, vertex, index) => {
    const previous = vertices[(index || vertices.length) - 1];
    const crosses = vertex.y > point.y !== previous.y > point.y;
    if (!crosses) return isInside;

    const crossingX =
      ((previous.x - vertex.x) * (point.y - vertex.y)) /
        (previous.y - vertex.y) +
      vertex.x;
    return point.x < crossingX ? !isInside : isInside;
  }, false);

const isInsideShape = (
  point: Point,
  center: Point,
  { shape, size }: Composition,
) => {
  if (shape === "circulo") {
    return Math.hypot(point.x - center.x, point.y - center.y) <= size / 2;
  }
  const vertices = SHAPE_POINTS[shape].map(([x, y]) => ({
    x: center.x + (x / 100 - 0.5) * size,
    y: center.y + (y / 100 - 0.5) * size,
  }));
  return isInsidePolygon(point, vertices);
};

export const isInsideArea = (point: Point, area: Area) =>
  point.x >= area.x &&
  point.x <= area.x + area.width &&
  point.y >= area.y &&
  point.y <= area.y + area.height;

export const findCutout = (
  point: Point,
  composition: Composition,
  area: Area,
  minSize: number,
): number | null => {
  const centers = composition.cutoutPositions
    .slice(0, composition.quantity)
    .map((position) => getCutoutCenter(position, area));

  const directHit = centers.findLastIndex((center) =>
    isInsideShape(point, center, composition),
  );
  if (directHit >= 0) return directHit;

  let nearest: number | null = null;
  let nearestDistance = Infinity;

  centers.forEach((center, index) => {
    const deltaX = Math.abs(point.x - center.x);
    const deltaY = Math.abs(point.y - center.y);
    if (Math.max(deltaX, deltaY) > minSize / 2) return;

    const distance = Math.hypot(deltaX, deltaY);
    if (distance <= nearestDistance) {
      nearest = index;
      nearestDistance = distance;
    }
  });

  return nearest;
};
