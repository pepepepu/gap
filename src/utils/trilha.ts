import {
  clampTrim,
  MAX_CLIP_LENGTH,
  MIN_CLIP_LENGTH,
  type Trim,
} from "../constants/clipe";

export type TrimTarget = "inicio" | "fim" | "janela";

const HANDLE_REACH = 30;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export const moveStart = (
  duration: number,
  { start, length }: Trim,
  time: number,
): Trim => {
  const end = start + length;
  const nextStart = clamp(
    time,
    0,
    Math.max(0, end - Math.min(MIN_CLIP_LENGTH, duration)),
  );
  return clampTrim(duration, {
    start: nextStart,
    length: Math.min(end - nextStart, MAX_CLIP_LENGTH),
  });
};

export const moveEnd = (
  duration: number,
  { start }: Trim,
  time: number,
): Trim => {
  const end = clamp(
    time,
    Math.min(duration, start + MIN_CLIP_LENGTH),
    duration,
  );
  const nextStart = Math.max(start, end - MAX_CLIP_LENGTH);
  return clampTrim(duration, { start: nextStart, length: end - nextStart });
};

export const moveWindow = (
  duration: number,
  { length }: Trim,
  time: number,
): Trim => clampTrim(duration, { start: time, length });

export const moveTrim = (
  target: TrimTarget,
  duration: number,
  trim: Trim,
  time: number,
): Trim => {
  if (target === "inicio") return moveStart(duration, trim, time);
  if (target === "fim") return moveEnd(duration, trim, time);
  return moveWindow(duration, trim, time);
};

export const getTargetTime = (target: TrimTarget, { start, length }: Trim) =>
  target === "fim" ? start + length : start;

export const findTrimTarget = (
  position: number,
  width: number,
  duration: number,
  { start, length }: Trim,
): TrimTarget | null => {
  const left = (start / duration) * width;
  const right = ((start + length) / duration) * width;
  const inner = Math.min(HANDLE_REACH, (right - left) / 3);

  if (position >= left - HANDLE_REACH && position <= left + inner) {
    const isNearerEnd = Math.abs(position - right) < Math.abs(position - left);
    if (!isNearerEnd) return "inicio";
  }
  if (position >= right - inner && position <= right + HANDLE_REACH) {
    return "fim";
  }
  return position > left && position < right ? "janela" : null;
};
