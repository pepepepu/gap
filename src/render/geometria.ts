import {
  FORMAT_DIMENSIONS,
  type Format,
  type Order,
  type Orientation,
  type Position,
} from "../constants/composicao";

export interface Point {
  x: number;
  y: number;
}

export interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Geometry {
  width: number;
  height: number;
  text: Area;
  image: Area;
}

export const getGeometry = (
  format: Format,
  orientation: Orientation,
  order: Order,
): Geometry => {
  const { width, height } = FORMAT_DIMENSIONS[format];
  const isHorizontal = orientation === "horizontal";
  const section = {
    width: isHorizontal ? width / 2 : width,
    height: isHorizontal ? height : height / 2,
  };
  const first: Area = { x: 0, y: 0, ...section };
  const second: Area = {
    x: isHorizontal ? section.width : 0,
    y: isHorizontal ? 0 : section.height,
    ...section,
  };

  return order === "text-first"
    ? { width, height, text: first, image: second }
    : { width, height, text: second, image: first };
};

const mix = (from: number, to: number, progress: number) =>
  from + (to - from) * progress;

const mixArea = (from: Area, to: Area, progress: number): Area => ({
  x: mix(from.x, to.x, progress),
  y: mix(from.y, to.y, progress),
  width: mix(from.width, to.width, progress),
  height: mix(from.height, to.height, progress),
});

export const mixGeometry = (
  from: Geometry,
  to: Geometry,
  progress: number,
): Geometry => ({
  width: mix(from.width, to.width, progress),
  height: mix(from.height, to.height, progress),
  text: mixArea(from.text, to.text, progress),
  image: mixArea(from.image, to.image, progress),
});

export const getCoverArea = (
  source: { width: number; height: number },
  target: Area,
): Area => {
  const scale = Math.max(
    target.width / source.width,
    target.height / source.height,
  );
  const width = source.width * scale;
  const height = source.height * scale;

  return {
    x: target.x + (target.width - width) / 2,
    y: target.y + (target.height - height) / 2,
    width,
    height,
  };
};

const clampPercentage = (value: number) => Math.min(100, Math.max(0, value));

export const getCutoutCenter = (position: Position, area: Area): Point => ({
  x: area.x + (position.x / 100) * area.width,
  y: area.y + (position.y / 100) * area.height,
});

export const getCutoutPosition = (center: Point, area: Area): Position => ({
  x: clampPercentage(((center.x - area.x) / area.width) * 100),
  y: clampPercentage(((center.y - area.y) / area.height) * 100),
});
