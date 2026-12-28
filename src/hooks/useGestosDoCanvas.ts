import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type RefObject,
} from "react";
import { DEFAULT_PHOTO_VIEW, type PhotoView } from "../constants/composicao";
import { findCutout, isInsideArea } from "../render/acerto";
import {
  getCutoutCenter,
  getCutoutPosition,
  type Geometry,
  type Point,
} from "../render/geometria";
import { panPhoto, zoomPhoto } from "../render/foto";
import {
  selectComposition,
  selectIsBusy,
  selectSource,
  useLacunaStore,
} from "../store/useLacunaStore";

const MIN_TOUCH_SIZE = 44;
const MIN_MOUSE_SIZE = 24;

const TAP_MOVEMENT = 10;
const DOUBLE_TAP_DELAY = 350;
const DOUBLE_TAP_DISTANCE = 30;

const WHEEL_SPEED = 0.0015;
const PINCH_WHEEL_SPEED = 0.01;
const WHEEL_LINE_HEIGHT = 16;
const MAX_WHEEL_DELTA = 120;

type HoverTarget = "cutout" | "photo" | null;

type GestureTarget =
  { type: "cutout"; index: number; offset: Point } | { type: "photo" };

interface CutoutGesture {
  type: "cutout";
  pointerId: number;
  index: number;
  offset: Point;
}

interface PhotoGesture {
  type: "photo";
  pointers: Map<number, Point>;
  start: Point;
  isTap: boolean;
}

interface Tap {
  position: Point;
  time: number;
}

type CanvasPointerEvent = PointerEvent<HTMLCanvasElement>;

type EditorState = ReturnType<typeof useLacunaStore.getState>;

const canEdit = (state: EditorState) =>
  selectSource(state) !== null && !selectIsBusy(state);

interface ScreenPosition {
  clientX: number;
  clientY: number;
}

const getScreenPoint = ({ clientX, clientY }: ScreenPosition): Point => ({
  x: clientX,
  y: clientY,
});

const getDistance = (first: Point, second: Point) =>
  Math.hypot(first.x - second.x, first.y - second.y);

const getMiddle = (first: Point, second: Point): Point => ({
  x: (first.x + second.x) / 2,
  y: (first.y + second.y) / 2,
});

const getCanvasPoint = (
  canvas: HTMLCanvasElement,
  position: Point,
  geometry: Geometry,
) => {
  const bounds = canvas.getBoundingClientRect();
  const pixel = geometry.width / bounds.width;

  return {
    point: {
      x: (position.x - bounds.left) * pixel,
      y: (position.y - bounds.top) * pixel,
    },
    pixel,
  };
};

const getGestureTarget = (
  event: CanvasPointerEvent,
  geometry: Geometry,
): GestureTarget | null => {
  const state = useLacunaStore.getState();
  const { point, pixel } = getCanvasPoint(
    event.currentTarget,
    getScreenPoint(event),
    geometry,
  );
  if (!canEdit(state) || !isInsideArea(point, geometry.image)) return null;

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

const updatePhotoView = (
  update: (
    view: PhotoView,
    source: { width: number; height: number },
  ) => PhotoView,
) => {
  const state = useLacunaStore.getState();
  const source = selectSource(state);
  if (source && canEdit(state))
    state.setPhotoView(update(state.photoView, source));
};

export const useGestosDoCanvas = (
  canvasRef: RefObject<HTMLCanvasElement | null>,
  geometryRef: RefObject<Geometry>,
) => {
  const isEnabled = useLacunaStore(canEdit);
  const setCutoutPosition = useLacunaStore((state) => state.setCutoutPosition);

  const gestureRef = useRef<CutoutGesture | PhotoGesture | null>(null);
  const lastTapRef = useRef<Tap | null>(null);
  const [activeCutout, setActiveCutout] = useState<number | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [hoverTarget, setHoverTarget] = useState<HoverTarget>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleWheel = (event: WheelEvent) => {
      const geometry = geometryRef.current;
      const { point } = getCanvasPoint(canvas, getScreenPoint(event), geometry);
      if (
        !canEdit(useLacunaStore.getState()) ||
        !isInsideArea(point, geometry.image)
      ) {
        return;
      }

      event.preventDefault();
      if (gestureRef.current) return;

      const unit =
        event.deltaMode === WheelEvent.DOM_DELTA_LINE ? WHEEL_LINE_HEIGHT : 1;
      const delta = Math.max(
        -MAX_WHEEL_DELTA,
        Math.min(MAX_WHEEL_DELTA, event.deltaY * unit),
      );
      const speed = event.ctrlKey ? PINCH_WHEEL_SPEED : WHEEL_SPEED;

      updatePhotoView((view, source) =>
        zoomPhoto(
          view,
          source,
          geometry.image,
          point,
          Math.exp(-delta * speed),
        ),
      );
    };

    canvas.addEventListener("wheel", handleWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", handleWheel);
  }, [canvasRef, geometryRef]);

  const moveCutout = (event: CanvasPointerEvent, gesture: CutoutGesture) => {
    const geometry = geometryRef.current;
    const { point } = getCanvasPoint(
      event.currentTarget,
      getScreenPoint(event),
      geometry,
    );
    const position = getCutoutPosition(
      { x: point.x - gesture.offset.x, y: point.y - gesture.offset.y },
      geometry.image,
    );
    setCutoutPosition(gesture.index, position);
  };

  const movePhoto = (event: CanvasPointerEvent, gesture: PhotoGesture) => {
    const previous = gesture.pointers.get(event.pointerId);
    if (!previous) return;

    const current = getScreenPoint(event);
    const other = [...gesture.pointers].find(
      ([pointerId]) => pointerId !== event.pointerId,
    )?.[1];
    gesture.pointers.set(event.pointerId, current);
    if (getDistance(gesture.start, current) > TAP_MOVEMENT) {
      gesture.isTap = false;
    }

    const geometry = geometryRef.current;
    const canvas = event.currentTarget;
    const from = other ? getMiddle(previous, other) : previous;
    const to = other ? getMiddle(current, other) : current;
    const { point, pixel } = getCanvasPoint(canvas, to, geometry);
    const delta = {
      x: (to.x - from.x) * pixel,
      y: (to.y - from.y) * pixel,
    };
    const factor = other
      ? getDistance(current, other) / Math.max(1, getDistance(previous, other))
      : 1;

    updatePhotoView((view, source) => {
      const panned = panPhoto(view, source, geometry.image, delta);
      return zoomPhoto(panned, source, geometry.image, point, factor);
    });
  };

  const finishTap = (event: CanvasPointerEvent) => {
    const tap = { position: getScreenPoint(event), time: event.timeStamp };
    const lastTap = lastTapRef.current;
    const isDoubleTap =
      lastTap !== null &&
      tap.time - lastTap.time <= DOUBLE_TAP_DELAY &&
      getDistance(tap.position, lastTap.position) <= DOUBLE_TAP_DISTANCE;

    lastTapRef.current = isDoubleTap ? null : tap;
    if (isDoubleTap) updatePhotoView(() => DEFAULT_PHOTO_VIEW);
  };

  const handlePointerDown = (event: CanvasPointerEvent) => {
    if (event.button !== 0) return;

    const gesture = gestureRef.current;
    const position = getScreenPoint(event);

    if (gesture) {
      if (gesture.type !== "photo" || gesture.pointers.size > 1) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      gesture.pointers.set(event.pointerId, position);
      gesture.isTap = false;
      return;
    }

    const target = getGestureTarget(event, geometryRef.current);
    if (!target) return;

    event.currentTarget.setPointerCapture(event.pointerId);

    if (target.type === "cutout") {
      lastTapRef.current = null;
      gestureRef.current = { ...target, pointerId: event.pointerId };
      setActiveCutout(target.index);
      return;
    }

    gestureRef.current = {
      type: "photo",
      pointers: new Map([[event.pointerId, position]]),
      start: position,
      isTap: true,
    };
    setIsPanning(true);
  };

  const handlePointerMove = (event: CanvasPointerEvent) => {
    const gesture = gestureRef.current;
    if (gesture?.type === "photo") {
      movePhoto(event, gesture);
      return;
    }
    if (gesture) {
      if (gesture.pointerId === event.pointerId) moveCutout(event, gesture);
      return;
    }
    if (event.pointerType !== "mouse") return;

    const target = getGestureTarget(event, geometryRef.current);
    setHoverTarget(target?.type ?? null);
  };

  const endGesture = (event: CanvasPointerEvent, isCancelled: boolean) => {
    const gesture = gestureRef.current;
    if (gesture?.type === "cutout" && gesture.pointerId === event.pointerId) {
      gestureRef.current = null;
      setActiveCutout(null);
      return;
    }
    if (gesture?.type !== "photo") return;
    if (!gesture.pointers.delete(event.pointerId)) return;
    if (gesture.pointers.size > 0) return;

    gestureRef.current = null;
    setIsPanning(false);
    if (gesture.isTap && !isCancelled) {
      finishTap(event);
    } else {
      lastTapRef.current = null;
    }
  };

  const getCursor = () => {
    if (!isEnabled) return "default";
    if (activeCutout !== null || isPanning) return "grabbing";
    if (hoverTarget === "cutout") return "grab";
    return hoverTarget === "photo" ? "move" : "default";
  };

  return {
    isEnabled,
    activeCutout: isEnabled ? activeCutout : null,
    cursor: getCursor(),
    handlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: (event: CanvasPointerEvent) => endGesture(event, false),
      onPointerCancel: (event: CanvasPointerEvent) => endGesture(event, true),
      onLostPointerCapture: (event: CanvasPointerEvent) =>
        endGesture(event, true),
      onPointerLeave: () => setHoverTarget(null),
    },
  };
};
