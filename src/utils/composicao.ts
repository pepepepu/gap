import {
  DEFAULT_PHOTO_VIEW,
  MAX_CUTOUTS,
  PLACEHOLDER_TEXT,
  type Composition,
  type Position,
} from "../constants/composicao";
import { theme } from "../styles/theme";

export const getWords = (text: string): string[] =>
  (text.trim() || PLACEHOLDER_TEXT).split(/\s+/);

export const getMaxCutouts = (text: string): number =>
  getWords(text).length - 1;

export const createRandomPositions = (): Position[] =>
  Array.from({ length: MAX_CUTOUTS }, () => ({
    x: Math.random() * 80 + 10,
    y: Math.random() * 80 + 10,
  }));

export const createComposition = (
  cutoutPositions: Position[] = createRandomPositions(),
): Composition => ({
  text: "",
  format: "1x1",
  orientation: "vertical",
  order: "text-first",
  separator: "()",
  shape: "quadrado",
  quantity: 4,
  size: 40,
  textSize: 32,
  font: "mono",
  align: "center",
  finish: "limpo",
  grain: 0,
  print: "nenhum",
  bgColor: theme.colors.surface,
  textColor: theme.colors.ink,
  cutoutPositions,
  photoView: DEFAULT_PHOTO_VIEW,
});

export const pickComposition = (composition: Composition): Composition => ({
  text: composition.text,
  format: composition.format,
  orientation: composition.orientation,
  order: composition.order,
  separator: composition.separator,
  shape: composition.shape,
  quantity: composition.quantity,
  size: composition.size,
  textSize: composition.textSize,
  font: composition.font,
  align: composition.align,
  finish: composition.finish,
  grain: composition.grain,
  print: composition.print,
  bgColor: composition.bgColor,
  textColor: composition.textColor,
  cutoutPositions: composition.cutoutPositions,
  photoView: composition.photoView,
});

export const isSameComposition = (first: Composition, second: Composition) =>
  Object.keys(pickComposition(first)).every(
    (key) =>
      first[key as keyof Composition] === second[key as keyof Composition],
  );
