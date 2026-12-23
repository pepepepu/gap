import { theme } from "../styles/theme";
import type { Composition } from "./composicao";

export type PresetId = "zine" | "capa" | "minimal" | "cmyk";

export type PresetSettings = Pick<
  Composition,
  | "font"
  | "align"
  | "separator"
  | "shape"
  | "finish"
  | "grain"
  | "print"
  | "bgColor"
  | "textColor"
>;

export interface Preset {
  id: PresetId;
  label: string;
  description: string;
  settings: PresetSettings;
}

const { colors } = theme;

export const PRESETS: Preset[] = [
  {
    id: "zine",
    label: "Zine",
    description: "Condensada, recorte tracejado, foto em P&B e grão médio",
    settings: {
      font: "condensada",
      align: "left",
      separator: "[]",
      shape: "quadrado",
      finish: "tracejado",
      grain: 45,
      print: "pb",
      bgColor: "#EADFC8",
      textColor: colors.ink,
    },
  },
  {
    id: "capa",
    label: "Capa",
    description: "Serif centralizada, recorte circular limpo e grão leve",
    settings: {
      font: "serif",
      align: "center",
      separator: "none",
      shape: "circulo",
      finish: "limpo",
      grain: 15,
      print: "nenhum",
      bgColor: "#1B2A41",
      textColor: colors.surface,
    },
  },
  {
    id: "minimal",
    label: "Minimal",
    description: "Sans centralizada, recorte limpo e sem efeitos",
    settings: {
      font: "sans",
      align: "center",
      separator: "()",
      shape: "quadrado",
      finish: "limpo",
      grain: 0,
      print: "nenhum",
      bgColor: colors.surface,
      textColor: colors.ink,
    },
  },
  {
    id: "cmyk",
    label: "CMYK",
    description: "Mono, recorte adesivo, foto em meio-tom e grão leve",
    settings: {
      font: "mono",
      align: "left",
      separator: "[]",
      shape: "quadrado",
      finish: "adesivo",
      grain: 12,
      print: "meiotom",
      bgColor: colors.yellow,
      textColor: colors.ink,
    },
  },
];
