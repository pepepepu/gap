export const MAX_CLIP_LENGTH = 15;
export const MIN_CLIP_LENGTH = 1;
export const TRIM_STEP = 0.1;
export const LARGE_TRIM_STEP = 1;

export interface Trim {
  start: number;
  length: number;
}

export interface TrimLimits {
  min: number;
  max: number;
}

export const CLIP_LIMITS: TrimLimits = {
  min: MIN_CLIP_LENGTH,
  max: MAX_CLIP_LENGTH,
};

export const FULL_TRIM: Trim = { start: 0, length: MAX_CLIP_LENGTH };

export const clampTrim = (
  duration: number,
  { start, length }: Trim,
  { min, max }: TrimLimits = CLIP_LIMITS,
): Trim => {
  const clipLength = Math.min(Math.max(length, min), max, duration);
  return {
    start: Math.min(Math.max(start, 0), duration - clipLength),
    length: clipLength,
  };
};

export const isSameTrim = (first: Trim | null, second: Trim | null) =>
  first?.start === second?.start && first?.length === second?.length;
