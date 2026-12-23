import {
  MAX_CUTOUTS,
  PLACEHOLDER_TEXT,
  type Position,
} from "../constants/composicao";

export const getWords = (text: string): string[] =>
  (text.trim() || PLACEHOLDER_TEXT).split(/\s+/);

export const getMaxCutouts = (text: string): number =>
  getWords(text).length - 1;

export const createRandomPositions = (): Position[] =>
  Array.from({ length: MAX_CUTOUTS }, () => ({
    x: Math.random() * 80 + 10,
    y: Math.random() * 80 + 10,
  }));
