import type { IconType } from "react-icons";
import {
  PiCircle,
  PiColumns,
  PiDeviceMobile,
  PiImage,
  PiProhibit,
  PiRectangle,
  PiRows,
  PiSquare,
  PiStar,
  PiTextAa,
  PiTriangle,
} from "react-icons/pi";
import type {
  Format,
  Order,
  Orientation,
  Separator,
  Shape,
} from "./composicao";

export interface SelectionOption<T extends string> {
  label: string;
  value: T;
  symbolText?: string;
  icon?: IconType;
}

export const FORMAT_OPTIONS: SelectionOption<Format>[] = [
  { label: "1x1", value: "1x1", icon: PiSquare },
  { label: "9:16", value: "9:16", icon: PiDeviceMobile },
  { label: "16:9", value: "16:9", icon: PiRectangle },
];

export const ORIENTATION_OPTIONS: SelectionOption<Orientation>[] = [
  { label: "Vertical", value: "vertical", icon: PiRows },
  { label: "Horizontal", value: "horizontal", icon: PiColumns },
];

export const ORDER_OPTIONS: SelectionOption<Order>[] = [
  { label: "Texto 1º", value: "text-first", icon: PiTextAa },
  { label: "Imagem 1º", value: "image-first", icon: PiImage },
];

export const SEPARATOR_OPTIONS: SelectionOption<Separator>[] = [
  { label: "Parênteses", value: "()", symbolText: "( )" },
  { label: "Colchetes", value: "[]", symbolText: "[ ]" },
  { label: "Chaves", value: "{}", symbolText: "{ }" },
  { label: "Asteriscos", value: "**", symbolText: "* *" },
  { label: "Nenhum", value: "none", icon: PiProhibit },
];

export const SHAPE_OPTIONS: SelectionOption<Shape>[] = [
  { label: "Quadrado", value: "quadrado", icon: PiSquare },
  { label: "Círculo", value: "circulo", icon: PiCircle },
  { label: "Triângulo", value: "triangulo", icon: PiTriangle },
  { label: "Estrela", value: "estrela", icon: PiStar },
];
