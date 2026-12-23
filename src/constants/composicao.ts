export type Format = "1x1" | "9:16" | "16:9";
export type Orientation = "vertical" | "horizontal";
export type Order = "text-first" | "image-first";
export type Separator = "()" | "[]" | "{}" | "**" | "none";
export type Shape = "quadrado" | "circulo" | "triangulo" | "estrela";

export type FontId = "mono" | "serif" | "sans" | "condensada";
export type Finish = "limpo" | "tracejado" | "adesivo";
export type PrintEffect = "nenhum" | "pb" | "duotone" | "meiotom";
export type TextAlign = "left" | "center" | "right";

export interface Position {
  x: number;
  y: number;
}

export interface PhotoView {
  zoom: number;
  x: number;
  y: number;
}

export interface Dimensions {
  width: number;
  height: number;
}

export interface Composition {
  text: string;
  format: Format;
  orientation: Orientation;
  order: Order;
  separator: Separator;
  shape: Shape;
  quantity: number;
  size: number;
  textSize: number;
  font: FontId;
  align: TextAlign;
  finish: Finish;
  grain: number;
  print: PrintEffect;
  bgColor: string;
  textColor: string;
  cutoutPositions: Position[];
  photoView: PhotoView;
}

export const PLACEHOLDER_TEXT = "preencha o espaço";
export const DEFAULT_PHOTO_VIEW: PhotoView = { zoom: 1, x: 0.5, y: 0.5 };

export const MAX_TEXT_LENGTH = 100;
export const MAX_CUTOUTS = Math.floor(MAX_TEXT_LENGTH / 2);

export const TEXT_SIZE_RANGE = { min: 12, max: 120 };
export const GRAIN_RANGE = { min: 0, max: 100 };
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

export const SHAPE_POINTS: Record<
  Exclude<Shape, "circulo">,
  [number, number][]
> = {
  quadrado: [
    [0, 0],
    [100, 0],
    [100, 100],
    [0, 100],
  ],
  triangulo: [
    [50, 0],
    [0, 100],
    [100, 100],
  ],
  estrela: [
    [50, 0],
    [61, 35],
    [98, 35],
    [68, 57],
    [79, 91],
    [50, 70],
    [21, 91],
    [32, 57],
    [2, 35],
    [39, 35],
  ],
};
