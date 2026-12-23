import {
  FORMAT_DIMENSIONS,
  MAX_CUTOUTS,
  PLACEHOLDER_TEXT,
  type Dimensions,
  type Format,
  type Orientation,
  type Position,
} from "../constants/composicao";

export const getWords = (text: string): string[] =>
  (text.trim() || PLACEHOLDER_TEXT).split(/\s+/);

export const getMaxCutouts = (text: string): number =>
  getWords(text).length - 1;

export const getImageSectionDimensions = (
  format: Format,
  orientation: Orientation,
): Dimensions => {
  const { width, height } = FORMAT_DIMENSIONS[format];
  return orientation === "horizontal"
    ? { width: width / 2, height }
    : { width, height: height / 2 };
};

export const createRandomPositions = (): Position[] =>
  Array.from({ length: MAX_CUTOUTS }, () => ({
    x: Math.random() * 80 + 10,
    y: Math.random() * 80 + 10,
  }));
