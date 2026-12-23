import { useRef, useState, type PointerEvent, type RefObject } from "react";
import { findCutout, isInsideArea } from "../render/acerto";
import {
  getCutoutCenter,
  getCutoutPosition,
  type Geometry,
  type Point,
} from "../render/geometria";
import { selectComposition, useLacunaStore } from "../store/useLacunaStore";

const MIN_TOUCH_SIZE = 44;
const MIN_MOUSE_SIZE = 24;

type GestureTarget =
  { type: "cutout"; index: number; offset: Point } | { type: "photo" };

interface CutoutGesture {
  pointerId: number;
  index: number;
  offset: Point;
}

type CanvasPointerEvent = PointerEvent<HTMLCanvasElement>;

const getCanvasPoint = (event: CanvasPointerEvent, geometry: Geometry) => {
  const bounds = event.currentTarget.getBoundingClientRect();
  const pixel = geometry.width / bounds.width;

  return {
    point: {
      x: (event.clientX - bounds.left) * pixel,
      y: (event.clientY - bounds.top) * pixel,
    },
    pixel,
  };
};

const getGestureTarget = (
  event: CanvasPointerEvent,
  geometry: Geometry,
): GestureTarget | null => {
  const state = useLacunaStore.getState();
  const { point, pixel } = getCanvasPoint(event, geometry);
  if (!state.previewSource || !isInsideArea(point, geometry.image)) return null;

  const minSize =
    event.pointerType === "mouse" ? MIN_MOUSE_SIZE : MIN_TOUCH_SIZE;
  const composition = selectComposition(state);
  const index = findCutout(point, composition, geometry.image, minSize * pixel);
  if (index === null) return { type: "photo" };

  const center = getCutoutCenter(
    composition.cutoutPositions[index],
    geometry.image,
  );
  return {
    type: "cutout",
    index,
    offset: { x: point.x - center.x, y: point.y - center.y },
  };
};

export const useGestosDoCanvas = (geometryRef: RefObject<Geometry>) => {
  const isEnabled = useLacunaStore((state) => state.previewSource !== null);
  const setCutoutPosition = useLacunaStore((state) => state.setCutoutPosition);

  const gestureRef = useRef<CutoutGesture | null>(null);
  const [activeCutout, setActiveCutout] = useState<number | null>(null);
  const [isHoveringCutout, setIsHoveringCutout] = useState(false);

  const moveCutout = (event: CanvasPointerEvent, gesture: CutoutGesture) => {
    const geometry = geometryRef.current;
    const { point } = getCanvasPoint(event, geometry);
    setCutoutPosition(
      gesture.index,
      getCutoutPosition(
        { x: point.x - gesture.offset.x, y: point.y - gesture.offset.y },
        geometry.image,
      ),
    );
  };

  const handlePointerDown = (event: CanvasPointerEvent) => {
    if (gestureRef.current || event.button !== 0) return;

    const target = getGestureTarget(event, geometryRef.current);
    if (target?.type !== "cutout") return;

    event.currentTarget.setPointerCapture(event.pointerId);
    gestureRef.current = {
      pointerId: event.pointerId,
      index: target.index,
      offset: target.offset,
    };
    setActiveCutout(target.index);
  };

  const handlePointerMove = (event: CanvasPointerEvent) => {
    const gesture = gestureRef.current;
    if (gesture) {
      if (gesture.pointerId === event.pointerId) moveCutout(event, gesture);
      return;
    }
    if (event.pointerType !== "mouse") return;

    const target = getGestureTarget(event, geometryRef.current);
    setIsHoveringCutout(target?.type === "cutout");
  };

  const handlePointerEnd = (event: CanvasPointerEvent) => {
    if (gestureRef.current?.pointerId !== event.pointerId) return;
    gestureRef.current = null;
    setActiveCutout(null);
  };

  const handlePointerLeave = () => setIsHoveringCutout(false);

  const getCursor = () => {
    if (!isEnabled) return "default";
    if (activeCutout !== null) return "grabbing";
    return isHoveringCutout ? "grab" : "default";
  };

  return {
    isEnabled,
    activeCutout: isEnabled ? activeCutout : null,
    cursor: getCursor(),
    handlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerEnd,
      onPointerCancel: handlePointerEnd,
      onLostPointerCapture: handlePointerEnd,
      onPointerLeave: handlePointerLeave,
    },
  };
};
