export type Format = "1x1" | "9:16" | "16:9";
export type Orientation = "vertical" | "horizontal";
export type Order = "text-first" | "image-first";
export type Separator = "()" | "[]" | "{}" | "**" | "none";
export type Shape = "quadrado" | "circulo" | "triangulo" | "estrela";

export interface Position {
  x: number;
  y: number;
}

export interface Dimensions {
  width: number;
  height: number;
}

export const PLACEHOLDER_TEXT = "preencha o espaço";
export const MAX_TEXT_LENGTH = 100;
export const MAX_CUTOUTS = Math.floor(MAX_TEXT_LENGTH / 2);

export const TEXT_SIZE_RANGE = { min: 12, max: 120 };
export const CUTOUT_SIZE_RANGE = { min: 10, max: 200 };

export const FORMAT_DIMENSIONS: Record<Format, Dimensions> = {
  "1x1": { width: 500, height: 500 },
  "9:16": { width: 360, height: 640 },
  "16:9": { width: 640, height: 360 },
};

export const SEPARATOR_CHARS: Record<Separator, [string, string]> = {
  "()": ["(", ")"],
  "[]": ["[", "]"],
  "{}": ["{", "}"],
  "**": ["*", "*"],
  none: ["", ""],
};
