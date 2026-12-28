import type { Point } from "../render/geometria";

const DOUBLE_TAP_DELAY = 350;
const DOUBLE_TAP_DISTANCE = 30;
const WHEEL_SPEED = 0.0015;
const PINCH_WHEEL_SPEED = 0.01;
const WHEEL_LINE_HEIGHT = 16;
const MAX_WHEEL_DELTA = 120;

export const TAP_MOVEMENT = 10;

export interface Tap {
  position: Point;
  time: number;
}

interface ScreenPosition {
  clientX: number;
  clientY: number;
}

export const getScreenPoint = ({
  clientX,
  clientY,
}: ScreenPosition): Point => ({ x: clientX, y: clientY });

export const getDistance = (first: Point, second: Point) =>
  Math.hypot(first.x - second.x, first.y - second.y);

const getMiddle = (first: Point, second: Point): Point => ({
  x: (first.x + second.x) / 2,
  y: (first.y + second.y) / 2,
});

export const isDoubleTap = (previous: Tap | null, tap: Tap) =>
  previous !== null &&
  tap.time - previous.time <= DOUBLE_TAP_DELAY &&
  getDistance(tap.position, previous.position) <= DOUBLE_TAP_DISTANCE;

export const getWheelFactor = (event: WheelEvent) => {
  const unit =
    event.deltaMode === WheelEvent.DOM_DELTA_LINE ? WHEEL_LINE_HEIGHT : 1;
  const delta = Math.max(
    -MAX_WHEEL_DELTA,
    Math.min(MAX_WHEEL_DELTA, event.deltaY * unit),
  );
  return Math.exp(-delta * (event.ctrlKey ? PINCH_WHEEL_SPEED : WHEEL_SPEED));
};

export const movePointer = (
  pointers: Map<number, Point>,
  pointerId: number,
  current: Point,
) => {
  const previous = pointers.get(pointerId);
  if (!previous) return null;

  const other = [...pointers].find(([id]) => id !== pointerId)?.[1];
  pointers.set(pointerId, current);
  const from = other ? getMiddle(previous, other) : previous;
  const to = other ? getMiddle(current, other) : current;
  return {
    to,
    delta: { x: to.x - from.x, y: to.y - from.y },
    factor: other
      ? getDistance(current, other) / Math.max(1, getDistance(previous, other))
      : 1,
  };
};
