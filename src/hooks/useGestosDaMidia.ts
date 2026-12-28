import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type RefObject,
} from "react";
import {
  DEFAULT_FRAMING,
  VIDEO_SIZE,
  type Framing,
  type RetrospectivePhoto,
} from "../constants/retrospectiva";
import type { Area, Point } from "../render/geometria";
import { panFraming, zoomFraming } from "../render/retrospectiva/enquadramento";
import { clamp } from "../render/retrospectiva/modelo";
import {
  selectFocusedPhoto,
  useRetrospectivaStore,
} from "../store/useRetrospectivaStore";
import {
  getDistance,
  getScreenPoint,
  getWheelFactor,
  isDoubleTap,
  movePointer,
  TAP_MOVEMENT,
  type Tap,
} from "../utils/gestos";

interface Gesture {
  pointers: Map<number, Point>;
  start: Point;
  isTap: boolean;
}

type StagePointerEvent = PointerEvent<HTMLDivElement>;
type RetrospectiveState = ReturnType<typeof useRetrospectivaStore.getState>;

const canFrame = (state: RetrospectiveState) =>
  selectFocusedPhoto(state) !== null && state.processing === null;

const updateFraming = (update: (photo: RetrospectivePhoto) => Framing) => {
  const state = useRetrospectivaStore.getState();
  const photo = selectFocusedPhoto(state);
  if (photo && canFrame(state)) state.setFraming(photo.id, update(photo));
};

const getPagePoint = (
  canvas: HTMLCanvasElement,
  { x, y }: Point,
  gap: Area,
) => {
  const bounds = canvas.getBoundingClientRect();
  const pixel = VIDEO_SIZE.width / bounds.width;
  return {
    pixel,
    point: {
      x: clamp((x - bounds.left) * pixel, gap.x, gap.x + gap.width),
      y: clamp((y - bounds.top) * pixel, gap.y, gap.y + gap.height),
    },
  };
};

export const useGestosDaMidia = (
  stageRef: RefObject<HTMLDivElement | null>,
  canvasRef: RefObject<HTMLCanvasElement | null>,
  gapRef: RefObject<Area | null>,
) => {
  const isEnabled = useRetrospectivaStore(canFrame);
  const gestureRef = useRef<Gesture | null>(null);
  const lastTapRef = useRef<Tap | null>(null);
  const [isPanning, setIsPanning] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !isEnabled) return;

    const handleWheel = (event: WheelEvent) => {
      const canvas = canvasRef.current;
      const gap = gapRef.current;
      if (!canvas || !gap) return;
      event.preventDefault();
      if (gestureRef.current) return;

      const { point } = getPagePoint(canvas, getScreenPoint(event), gap);
      updateFraming(({ framing, source }) =>
        zoomFraming(
          framing,
          source,
          gap,
          point,
          framing.zoom * getWheelFactor(event),
        ),
      );
    };

    stage.addEventListener("wheel", handleWheel, { passive: false });
    return () => stage.removeEventListener("wheel", handleWheel);
  }, [stageRef, canvasRef, gapRef, isEnabled]);

  const handlePointerDown = (event: StagePointerEvent) => {
    if (!isEnabled || event.button !== 0) return;
    const position = getScreenPoint(event);
    const gesture = gestureRef.current;
    if (gesture && gesture.pointers.size > 1) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    if (gesture) {
      gesture.pointers.set(event.pointerId, position);
      gesture.isTap = false;
      return;
    }
    gestureRef.current = {
      pointers: new Map([[event.pointerId, position]]),
      start: position,
      isTap: true,
    };
    setIsPanning(true);
  };

  const handlePointerMove = (event: StagePointerEvent) => {
    const gesture = gestureRef.current;
    const canvas = canvasRef.current;
    const gap = gapRef.current;
    if (!gesture || !canvas || !gap) return;

    const current = getScreenPoint(event);
    const move = movePointer(gesture.pointers, event.pointerId, current);
    if (!move) return;
    if (getDistance(gesture.start, current) > TAP_MOVEMENT) {
      gesture.isTap = false;
    }

    const { point, pixel } = getPagePoint(canvas, move.to, gap);
    const delta = { x: move.delta.x * pixel, y: move.delta.y * pixel };
    updateFraming(({ framing, source }) => {
      const panned = panFraming(framing, source, gap, delta);
      return move.factor === 1
        ? panned
        : zoomFraming(panned, source, gap, point, panned.zoom * move.factor);
    });
  };

  const endGesture = (event: StagePointerEvent, isCancelled: boolean) => {
    const gesture = gestureRef.current;
    if (!gesture?.pointers.delete(event.pointerId)) return;
    if (gesture.pointers.size > 0) return;

    gestureRef.current = null;
    setIsPanning(false);
    if (!gesture.isTap || isCancelled) {
      lastTapRef.current = null;
      return;
    }
    const tap = { position: getScreenPoint(event), time: event.timeStamp };
    const isReset = isDoubleTap(lastTapRef.current, tap);
    lastTapRef.current = isReset ? null : tap;
    if (isReset) updateFraming(() => DEFAULT_FRAMING);
  };

  return {
    isEnabled,
    isPanning,
    handlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: (event: StagePointerEvent) => endGesture(event, false),
      onPointerCancel: (event: StagePointerEvent) => endGesture(event, true),
      onLostPointerCapture: (event: StagePointerEvent) =>
        endGesture(event, true),
    },
  };
};
