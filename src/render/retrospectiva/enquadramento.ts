import {
  DEFAULT_FRAMING,
  MAX_FRAMING_ZOOM,
  type Framing,
} from "../../constants/retrospectiva";
import type { Area, Point } from "../geometria";
import { clamp } from "./modelo";

const NO_OVERFLOW = 0.000001;

interface Size {
  width: number;
  height: number;
}

const clampZoom = (zoom: number) => clamp(zoom, 1, MAX_FRAMING_ZOOM);

const getOverflow = (zoom: number, source: Size, area: Size) => {
  const scale =
    Math.max(area.width / source.width, area.height / source.height) * zoom;
  const getSide = (total: number, visible: number) =>
    Math.max(0, total * scale - visible);
  return {
    scale,
    x: getSide(source.width, area.width),
    y: getSide(source.height, area.height),
  };
};

const getPan = (offset: number, overflow: number, side: number) =>
  overflow > side * NO_OVERFLOW ? clamp((offset * 2) / overflow, -1, 1) : null;

export const isDefaultFraming = ({ zoom, panX, panY }: Framing) =>
  zoom === DEFAULT_FRAMING.zoom &&
  panX === DEFAULT_FRAMING.panX &&
  panY === DEFAULT_FRAMING.panY;

export const getVisibleArea = (
  { zoom, panX, panY }: Framing,
  source: Size,
  area: Size,
): Area => {
  const scale =
    Math.max(area.width / source.width, area.height / source.height) *
    clampZoom(zoom);
  const width = Math.min(source.width, area.width / scale);
  const height = Math.min(source.height, area.height / scale);
  return {
    x: ((source.width - width) / 2) * (1 - clamp(panX, -1, 1)),
    y: ((source.height - height) / 2) * (1 - clamp(panY, -1, 1)),
    width,
    height,
  };
};

export const panFraming = (
  framing: Framing,
  source: Size,
  area: Size,
  delta: Point,
): Framing => {
  const overflow = getOverflow(framing.zoom, source, area);
  const move = (pan: number, change: number, total: number, side: number) =>
    getPan((pan * total) / 2 + change, total, side) ?? pan;
  return {
    zoom: framing.zoom,
    panX: move(framing.panX, delta.x, overflow.x, area.width),
    panY: move(framing.panY, delta.y, overflow.y, area.height),
  };
};

export const zoomFraming = (
  framing: Framing,
  source: Size,
  area: Area,
  point: Point,
  nextZoom: number,
): Framing => {
  const zoom = clampZoom(nextZoom);
  const current = getOverflow(framing.zoom, source, area);
  const next = getOverflow(zoom, source, area);
  const ratio = next.scale / current.scale;
  const move = (
    pan: number,
    distance: number,
    total: number,
    nextTotal: number,
    side: number,
  ) => {
    const offset = (pan * total) / 2;
    return getPan(distance - (distance - offset) * ratio, nextTotal, side) ?? 0;
  };
  return {
    zoom,
    panX: move(
      framing.panX,
      point.x - area.x - area.width / 2,
      current.x,
      next.x,
      area.width,
    ),
    panY: move(
      framing.panY,
      point.y - area.y - area.height / 2,
      current.y,
      next.y,
      area.height,
    ),
  };
};
