import type { CaptureKind } from "../store/useLacunaStore";
import type { IconName } from "../components/atoms/Icone/icones";
import type {
  Finish,
  FontId,
  Format,
  Order,
  Orientation,
  PrintEffect,
  Separator,
  Shape,
  TextAlign,
} from "./composicao";
import { FONTS } from "./fontes";

export interface SelectionOption<T extends string> {
  label: string;
  value: T;
  name?: string;
  symbolText?: string;
  fontFamily?: string;
  icon?: IconName;
}

export const CAPTURE_OPTIONS: {
  label: string;
  value: CaptureKind;
  icon: IconName;
}[] = [
  { label: "Modo Foto", value: "foto", icon: "capturar" },
  { label: "Modo Vídeo", value: "video", icon: "filmar" },
];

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

export const FONT_OPTIONS: SelectionOption<FontId>[] = [
  {
    label: "Mono",
    name: "Mono, Google Sans Code",
    value: "mono",
    fontFamily: FONTS.mono.family,
  },
  {
    label: "Serif",
    name: "Serif, Instrument Serif",
    value: "serif",
    fontFamily: FONTS.serif.family,
  },
  {
    label: "Sans",
    name: "Sans, Plus Jakarta Sans",
    value: "sans",
    fontFamily: FONTS.sans.family,
  },
  {
    label: "Cond.",
    name: "Condensada, Oswald",
    value: "condensada",
    fontFamily: FONTS.condensada.family,
  },
];

export const ALIGN_OPTIONS: SelectionOption<TextAlign>[] = [
  { label: "Esquerda", value: "left", icon: "alinharEsquerda" },
  { label: "Centro", value: "center", icon: "alinharCentro" },
  { label: "Direita", value: "right", icon: "alinharDireita" },
];

export const FINISH_OPTIONS: SelectionOption<Finish>[] = [
  { label: "Limpo", value: "limpo", icon: "limpo" },
  { label: "Tracejado", value: "tracejado", icon: "tracejado" },
  { label: "Adesivo", value: "adesivo", icon: "adesivo" },
];

export const PRINT_OPTIONS: SelectionOption<PrintEffect>[] = [
  { label: "Nenhum", value: "nenhum" },
  { label: "P&B", name: "Preto e branco", value: "pb" },
  { label: "Duotone", value: "duotone" },
  { label: "Meio-tom", value: "meiotom" },
];
