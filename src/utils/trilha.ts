import {
  clampTrim,
  CLIP_LIMITS,
  type Trim,
  type TrimLimits,
} from "../constants/clipe";

export type TrimTarget = "inicio" | "fim" | "janela";

const HANDLE_REACH = 30;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export const moveStart = (
  duration: number,
  { start, length }: Trim,
  time: number,
  limits: TrimLimits = CLIP_LIMITS,
): Trim => {
  const end = start + length;
  const nextStart = clamp(
    time,
    0,
    Math.max(0, end - Math.min(limits.min, duration)),
  );
  return clampTrim(
    duration,
    {
      start: nextStart,
      length: Math.min(end - nextStart, limits.max),
    },
    limits,
  );
};

export const moveEnd = (
  duration: number,
  { start }: Trim,
  time: number,
  limits: TrimLimits = CLIP_LIMITS,
): Trim => {
  const end = clamp(time, Math.min(duration, start + limits.min), duration);
  const nextStart = Math.max(start, end - limits.max);
  return clampTrim(
    duration,
    { start: nextStart, length: end - nextStart },
    limits,
  );
};

export const moveWindow = (
  duration: number,
  { length }: Trim,
  time: number,
  limits: TrimLimits = CLIP_LIMITS,
): Trim => clampTrim(duration, { start: time, length }, limits);

export const moveTrim = (
  target: TrimTarget,
  duration: number,
  trim: Trim,
  time: number,
  limits: TrimLimits = CLIP_LIMITS,
): Trim => {
  if (target === "inicio") return moveStart(duration, trim, time, limits);
  if (target === "fim") return moveEnd(duration, trim, time, limits);
  return moveWindow(duration, trim, time, limits);
};

export const getTargetTime = (target: TrimTarget, { start, length }: Trim) =>
  target === "fim" ? start + length : start;

export const findTrimTarget = (
  position: number,
  width: number,
  duration: number,
  { start, length }: Trim,
  windowReach = 0,
): TrimTarget | null => {
  const left = (start / duration) * width;
  const right = ((start + length) / duration) * width;
  const inner = Math.min(HANDLE_REACH, (right - left) / 3);

  const middle = (left + right) / 2;
  if (
    right - left < windowReach &&
    Math.abs(position - middle) <= windowReach / 2
  ) {
    return "janela";
  }

  if (position >= left - HANDLE_REACH && position <= left + inner) {
    const isNearerEnd = Math.abs(position - right) < Math.abs(position - left);
    if (!isNearerEnd) return "inicio";
  }
  if (position >= right - inner && position <= right + HANDLE_REACH) {
    return "fim";
  }
  return position > left && position < right ? "janela" : null;
};
