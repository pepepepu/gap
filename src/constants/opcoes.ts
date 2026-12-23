import type { IconName } from "../components/atoms/Icone/icones";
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
  icon?: IconName;
}

export const FORMAT_OPTIONS: SelectionOption<Format>[] = [
  { label: "1x1", value: "1x1", icon: "quadrado" },
  { label: "9:16", value: "9:16", icon: "retrato" },
  { label: "16:9", value: "16:9", icon: "paisagem" },
];

export const ORIENTATION_OPTIONS: SelectionOption<Orientation>[] = [
  { label: "Vertical", value: "vertical", icon: "vertical" },
  { label: "Horizontal", value: "horizontal", icon: "horizontal" },
];

export const ORDER_OPTIONS: SelectionOption<Order>[] = [
  { label: "Texto 1º", value: "text-first", icon: "textoPrimeiro" },
  { label: "Imagem 1º", value: "image-first", icon: "imagemPrimeiro" },
];

export const SEPARATOR_OPTIONS: SelectionOption<Separator>[] = [
  { label: "Parênteses", value: "()", symbolText: "( )" },
  { label: "Colchetes", value: "[]", symbolText: "[ ]" },
  { label: "Chaves", value: "{}", symbolText: "{ }" },
  { label: "Asteriscos", value: "**", symbolText: "* *" },
  { label: "Nenhum", value: "none", icon: "nenhum" },
];

export const SHAPE_OPTIONS: SelectionOption<Shape>[] = [
  { label: "Quadrado", value: "quadrado", icon: "quadrado" },
  { label: "Círculo", value: "circulo", icon: "circulo" },
  { label: "Triângulo", value: "triangulo", icon: "triangulo" },
  { label: "Estrela", value: "estrela", icon: "estrela" },
];
