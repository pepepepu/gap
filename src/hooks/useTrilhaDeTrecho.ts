import {
  useEffect,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from "react";
import { LARGE_TRIM_STEP, TRIM_STEP } from "../constants/clipe";
import { selectIsBusy, useLacunaStore } from "../store/useLacunaStore";
import type { VideoClip } from "../utils/clipe";
import { formatClock } from "../utils/tempo";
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
}

type TrackEvent = PointerEvent<HTMLDivElement>;

export const useTrilhaDeTrecho = (
  clip: VideoClip,
  railRef: RefObject<HTMLDivElement | null>,
) => {
  const isBusy = useLacunaStore(selectIsBusy);
  const isDisabled = isBusy || clip.player === null;
  const gestureRef = useRef<Gesture | null>(null);
  const keyTimerRef = useRef<number | undefined>(undefined);
  const { duration, start, length } = clip;

  const releaseScrub = () => {
    window.clearTimeout(keyTimerRef.current);
    gestureRef.current = null;
    useLacunaStore.getState().setScrubTime(null);
  };

  useEffect(
    () => () => {
      window.clearTimeout(keyTimerRef.current);
      gestureRef.current = null;
      useLacunaStore.getState().setScrubTime(null);
    },
    [],
  );

  const applyMove = (target: TrimTarget, time: number) => {
    const { setTrim, setScrubTime } = useLacunaStore.getState();
    const trim = moveTrim(target, duration, { start, length }, time);
    const targetTime = getTargetTime(target, trim);
    setTrim(trim);
    setScrubTime(
      target === "fim"
        ? Math.max(trim.start, targetTime - LAST_FRAME)
        : targetTime,
    );
  };

  const getPosition = (event: TrackEvent) => {
    const bounds = railRef.current?.getBoundingClientRect();
    return bounds
      ? { x: event.clientX - bounds.left, width: bounds.width }
      : null;
  };

  const handlePointerDown = (event: TrackEvent) => {
    if (isDisabled || event.button !== 0 || gestureRef.current) return;
    const position = getPosition(event);
    if (!position?.width) return;

    event.preventDefault();
    window.clearTimeout(keyTimerRef.current);
    const time = (position.x / position.width) * duration;
    const target = findTrimTarget(position.x, position.width, duration, clip);
    const slider = event.currentTarget.querySelector<HTMLElement>(
      `[data-alvo="${target ?? "janela"}"]`,
    );
    slider?.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    gestureRef.current = {
      target: target ?? "janela",
      pointerId: event.pointerId,
      offset: target ? time - getTargetTime(target, clip) : length / 2,
    };
    applyMove(
      target ?? "janela",
      target ? getTargetTime(target, clip) : time - length / 2,
    );
  };

  const handlePointerMove = (event: TrackEvent) => {
    const gesture = gestureRef.current;
    if (gesture?.pointerId !== event.pointerId || isDisabled) return;
    const position = getPosition(event);
    if (!position?.width) return;
    const time = (position.x / position.width) * duration;
    applyMove(gesture.target, time - gesture.offset);
  };

  const handlePointerEnd = (event: TrackEvent) => {
    if (gestureRef.current?.pointerId === event.pointerId) releaseScrub();
  };

  const handleKeyDown = (event: KeyboardEvent, target: TrimTarget) => {
    if (isDisabled) return;
    const step = event.shiftKey ? LARGE_TRIM_STEP : TRIM_STEP;
    const time = getTargetTime(target, clip);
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
    window.clearTimeout(keyTimerRef.current);
    keyTimerRef.current = window.setTimeout(releaseScrub, KEY_SCRUB_DELAY);
  };

  const getSliderProps = (target: TrimTarget, label: string) => {
    const time = getTargetTime(target, clip);
    return {
      role: "slider",
      tabIndex: isDisabled ? -1 : 0,
      "data-alvo": target,
      "aria-label": label,
      "aria-valuemin": 0,
      "aria-valuemax": Number(duration.toFixed(1)),
      "aria-valuenow": Number(time.toFixed(1)),
      "aria-valuetext": formatClock(time),
      "aria-disabled": isDisabled,
      onKeyDown: (event: KeyboardEvent) => handleKeyDown(event, target),
    };
  };

  return {
    isDisabled,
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
