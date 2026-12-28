export const MAX_CLIP_LENGTH = 15;
export const MIN_CLIP_LENGTH = 1;
export const TRIM_STEP = 0.1;
export const LARGE_TRIM_STEP = 1;

export interface Trim {
  start: number;
  length: number;
}

export const FULL_TRIM: Trim = { start: 0, length: MAX_CLIP_LENGTH };

export const clampTrim = (duration: number, { start, length }: Trim): Trim => {
  const clipLength = Math.min(
    Math.max(length, MIN_CLIP_LENGTH),
    MAX_CLIP_LENGTH,
    duration,
  );
  return {
    start: Math.min(Math.max(start, 0), duration - clipLength),
    length: clipLength,
  };
};

export const isSameTrim = (first: Trim | null, second: Trim | null) =>
  first?.start === second?.start && first?.length === second?.length;
