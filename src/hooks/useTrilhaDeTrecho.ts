import {
  useEffect,
  useLayoutEffect,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from "react";
import {
  LARGE_TRIM_STEP,
  TRIM_STEP,
  type Trim,
  type TrimLimits,
} from "../constants/clipe";
import {
  findTrimTarget,
  getTargetTime,
  moveTrim,
  type TrimTarget,
} from "../utils/trilha";

const LAST_FRAME = 0.04;
const KEY_SCRUB_DELAY = 600;

interface Gesture {
  target: TrimTarget;
  pointerId: number;
  offset: number;
  left: number;
  width: number;
}

type TrackEvent = PointerEvent<HTMLDivElement>;

export interface TrimTrackOptions {
  clip: Trim & { duration: number };
  isDisabled: boolean;
  limits?: TrimLimits;
  windowReach?: number;
  onScrub: (time: number) => void;
  onRelease: (trim: Trim) => void | Promise<void>;
}

export const useTrilhaDeTrecho = (
  {
    clip,
    isDisabled,
    limits,
    windowReach,
    onScrub,
    onRelease,
  }: TrimTrackOptions,
  railRef: RefObject<HTMLDivElement | null>,
  paint: (trim: Trim, duration: number) => void,
) => {
  const gestureRef = useRef<Gesture | null>(null);
  const keyTimerRef = useRef<number | null>(null);
  const draftRef = useRef<Trim | null>(null);
  const pointerRef = useRef<number | null>(null);
  const frameRef = useRef(0);
  const clipRef = useRef(clip);
  const { duration } = clip;

  useLayoutEffect(() => {
    clipRef.current = clip;
    paint(draftRef.current ?? clip, clip.duration);
  });

  const clearKeyTimer = () => {
    if (keyTimerRef.current !== null) window.clearTimeout(keyTimerRef.current);
    keyTimerRef.current = null;
  };

  const applyMove = (target: TrimTarget, time: number) => {
    const current = draftRef.current ?? clipRef.current;
    const trim = moveTrim(target, duration, current, time, limits);
    const targetTime = getTargetTime(target, trim);
    draftRef.current = trim;
    paint(trim, duration);
    onScrub(
      target === "fim"
        ? Math.max(trim.start, targetTime - LAST_FRAME)
        : targetTime,
    );
  };

  const applyPointer = () => {
    const gesture = gestureRef.current;
    const position = pointerRef.current;
    pointerRef.current = null;
    if (!gesture || position === null) return;
    const time = ((position - gesture.left) / gesture.width) * duration;
    applyMove(gesture.target, time - gesture.offset);
  };

  const release = async () => {
    clearKeyTimer();
    cancelAnimationFrame(frameRef.current);
    applyPointer();
    gestureRef.current = null;
    const draft = draftRef.current;
    if (!draft) return;
    await onRelease(draft);
    if (draftRef.current !== draft || gestureRef.current) return;
    draftRef.current = null;
    paint(clipRef.current, clipRef.current.duration);
  };

  useEffect(
    () => () => {
      if (keyTimerRef.current !== null) {
        window.clearTimeout(keyTimerRef.current);
      }
      cancelAnimationFrame(frameRef.current);
      keyTimerRef.current = null;
      gestureRef.current = null;
    },
    [],
  );

  const handlePointerDown = (event: TrackEvent) => {
    if (isDisabled || event.button !== 0 || gestureRef.current) return;
    const bounds = railRef.current?.getBoundingClientRect();
    if (!bounds?.width) return;

    event.preventDefault();
    clearKeyTimer();
    const current = draftRef.current ?? clip;
    const { left, width } = bounds;
    const position = event.clientX - left;
    const time = (position / width) * duration;
    const target = findTrimTarget(
      position,
      width,
      duration,
      current,
      windowReach,
    );
    const slider = event.currentTarget.querySelector<HTMLElement>(
      `[data-alvo="${target ?? "janela"}"]`,
    );
    slider?.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    gestureRef.current = {
      target: target ?? "janela",
      pointerId: event.pointerId,
      offset: target
        ? time - getTargetTime(target, current)
        : current.length / 2,
      left,
      width,
    };
    applyMove(
      target ?? "janela",
      target ? getTargetTime(target, current) : time - current.length / 2,
    );
  };

  const handlePointerMove = (event: TrackEvent) => {
    if (gestureRef.current?.pointerId !== event.pointerId || isDisabled) return;
    if (pointerRef.current === null) {
      frameRef.current = requestAnimationFrame(applyPointer);
    }
    pointerRef.current = event.clientX;
  };

  const handlePointerEnd = (event: TrackEvent) => {
    if (gestureRef.current?.pointerId === event.pointerId) void release();
  };

  const handleKeyDown = (event: KeyboardEvent, target: TrimTarget) => {
    if (isDisabled) return;
    const step = event.shiftKey ? LARGE_TRIM_STEP : TRIM_STEP;
    const time = getTargetTime(target, draftRef.current ?? clip);
    const times: Record<string, number> = {
      ArrowLeft: time - step,
      ArrowDown: time - step,
      ArrowRight: time + step,
      ArrowUp: time + step,
      PageDown: time - LARGE_TRIM_STEP,
      PageUp: time + LARGE_TRIM_STEP,
      Home: 0,
      End: duration,
    };
    const nextTime = times[event.key];
    if (nextTime === undefined) return;

    event.preventDefault();
    event.stopPropagation();
    applyMove(target, nextTime);
    clearKeyTimer();
    keyTimerRef.current = window.setTimeout(
      () => void release(),
      KEY_SCRUB_DELAY,
    );
  };

  const handleBlur = () => {
    if (keyTimerRef.current !== null) void release();
  };

  const getSliderProps = (target: TrimTarget, label: string) => ({
    role: "slider",
    tabIndex: isDisabled ? -1 : 0,
    "data-alvo": target,
    "aria-label": label,
    "aria-valuemin": 0,
    "aria-valuemax": Number(duration.toFixed(1)),
    "aria-disabled": isDisabled,
    onKeyDown: (event: KeyboardEvent) => handleKeyDown(event, target),
    onBlur: handleBlur,
  });

  return {
    getSliderProps,
    trackHandlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerEnd,
      onPointerCancel: handlePointerEnd,
      onLostPointerCapture: handlePointerEnd,
    },
  };
};
