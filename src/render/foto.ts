import type { PhotoView } from "../constants/composicao";
import type { Area, Point } from "./geometria";

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

interface Size {
  width: number;
  height: number;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const getPhotoSize = (source: Size, area: Size, zoom: number): Size => {
  const scale =
    Math.max(area.width / source.width, area.height / source.height) * zoom;
  return { width: source.width * scale, height: source.height * scale };
};

const clampFocus = (focus: number, visible: number, total: number) => {
  const margin = Math.min(0.5, visible / total / 2);
  return clamp(focus, margin, 1 - margin);
};

const clampView = (view: PhotoView, source: Size, area: Size): PhotoView => {
  const size = getPhotoSize(source, area, view.zoom);
  return {
    zoom: view.zoom,
    x: clampFocus(view.x, area.width, size.width),
    y: clampFocus(view.y, area.height, size.height),
  };
};

export const getPhotoArea = (
  view: PhotoView,
  source: Size,
  area: Area,
): Area => {
  const { x, y, zoom } = clampView(view, source, area);
  const { width, height } = getPhotoSize(source, area, zoom);

  return {
    x: area.x + area.width / 2 - x * width,
    y: area.y + area.height / 2 - y * height,
    width,
    height,
  };
};

export const panPhoto = (
  view: PhotoView,
  source: Size,
  area: Area,
  delta: Point,
): PhotoView => {
  const { x, y, zoom } = clampView(view, source, area);
  const { width, height } = getPhotoSize(source, area, zoom);

  return clampView(
    { zoom, x: x - delta.x / width, y: y - delta.y / height },
    source,
    area,
  );
};

export const zoomPhoto = (
  view: PhotoView,
  source: Size,
  area: Area,
  point: Point,
  factor: number,
): PhotoView => {
  const { x, y, zoom } = clampView(view, source, area);
  const nextZoom = clamp(zoom * factor, MIN_ZOOM, MAX_ZOOM);
  const size = getPhotoSize(source, area, zoom);
  const nextSize = getPhotoSize(source, area, nextZoom);
  const offset = {
    x: point.x - (area.x + area.width / 2),
    y: point.y - (area.y + area.height / 2),
  };

  return clampView(
    {
      zoom: nextZoom,
      x: x + offset.x / size.width - offset.x / nextSize.width,
      y: y + offset.y / size.height - offset.y / nextSize.height,
    },
    source,
    area,
  );
};
