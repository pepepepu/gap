import { theme } from "../styles/theme";
import { CURATED_SWATCHES, type ColorSwatch } from "./cores";
import { GALLERY_MODE, LIVE_MODE, RETROSPECTIVE_MODE } from "./modos";
import type { SelectionOption } from "./opcoes";
import {
  BRAND_COLORS,
  type CalendarRhythm,
  type Choreography,
  type ColorMode,
  type CoverPause,
  type GapRatio,
  type GapSymbol,
  type GridSize,
  type Model,
  type Pace,
  type PaperMode,
  type PhotoOrder,
  type Veil,
  type VideoDuration,
} from "./retrospectiva";

export type StyleTarget = "papel" | "simbolo" | "grao";

export const STYLE_TARGET_OPTIONS: SelectionOption<StyleTarget>[] = [
  { label: "Fundo", value: "papel", icon: "corFixa" },
  { label: "Símbolos", value: "simbolo", icon: "simbolo" },
  { label: "Grão", value: "grao", icon: "efeitos" },
];

export const SYMBOL_OPTIONS: SelectionOption<GapSymbol>[] = [
  { label: "Colchetes", value: "[]", symbolText: "[ ]" },
  { label: "Chaves", value: "{}", symbolText: "{ }" },
  { label: "Asteriscos", value: "**", symbolText: "* *" },
  { label: "Parênteses", value: "()", symbolText: "( )" },
  { label: "Barras", value: "//", symbolText: "/ /" },
  { label: "Nenhum", value: "nenhum", icon: "nenhum" },
];

export const MODEL_OPTIONS: SelectionOption<Model>[] = [
  { label: "Vão único", value: "single", icon: "vaoUnico" },
  { label: "Múltiplos vãos", value: "grid", icon: "multiplosVaos" },
  { label: "Calendário", value: "calendar", icon: "calendario" },
];

export const RATIO_OPTIONS: SelectionOption<GapRatio>[] = [
  { label: "Compacto", value: "compacto", icon: "compacto" },
  { label: "1:1", name: "Quadrado, 1:1", value: "quadrado", icon: "quadrado" },
  { label: "3:4", name: "Retrato, 3:4", value: "retrato", icon: "retrato" },
];

export const GRID_OPTIONS: SelectionOption<GridSize>[] = [
  { label: "6", name: "6 vãos", value: "6", icon: "seisVaos" },
  { label: "9", name: "9 vãos", value: "9", icon: "noveVaos" },
  { label: "12", name: "12 vãos", value: "12", icon: "dozeVaos" },
];

export const CHOREOGRAPHY_OPTIONS: SelectionOption<Choreography>[] = [
  { label: "Cascata", value: "cascata", icon: "cascata" },
  { label: "Pulso", value: "pulso", icon: "pulso" },
];

export const CALENDAR_RHYTHM_OPTIONS: SelectionOption<CalendarRhythm>[] = [
  { label: "Cascata", value: "cascata", icon: "cascata" },
  { label: "Pulsando", value: "pulsando", icon: "pulso" },
];

export const COLOR_MODE_OPTIONS: SelectionOption<ColorMode>[] = [
  { label: "Fixo", value: "fixo", icon: "corFixa" },
  { label: "Da foto", value: "foto", icon: "imagem" },
  { label: "Aleatório", value: "aleatorio", icon: "embaralhar" },
];

export const PAPER_MODE_OPTIONS: SelectionOption<PaperMode>[] = [
  ...COLOR_MODE_OPTIONS,
  { label: "Imagem", value: "imagem", icon: "imagemDeFundo" },
];

export const VEIL_OPTIONS: SelectionOption<Veil>[] = [
  { label: "Claro", value: "claro", icon: "claro" },
  { label: "Escuro", value: "escuro", icon: "escuro" },
  { label: "Nenhum", value: "nenhum", icon: "nenhum" },
];

export const CAPTION_OPTIONS: SelectionOption<"visivel" | "oculta">[] = [
  { label: "Mostrar", value: "visivel" },
  { label: "Ocultar", value: "oculta" },
];

export const DURATION_OPTIONS: SelectionOption<VideoDuration>[] = [
  { label: "10s", name: "10 segundos", value: "10" },
  { label: "15s", name: "15 segundos", value: "15" },
  { label: "20s", name: "20 segundos", value: "20" },
];

export const PACE_OPTIONS: SelectionOption<Pace>[] = [
  { label: "Rápido", value: "rapido", icon: "rapido" },
  { label: "Médio", value: "medio", icon: "medio" },
  { label: "Lento", value: "lento", icon: "lento" },
];

export const ORDER_OPTIONS: SelectionOption<PhotoOrder>[] = [
  { label: "Sequência", value: "sequencia", icon: "sequencia" },
  { label: "Aleatório", value: "aleatoria", icon: "embaralhar" },
  { label: "Vai e volta", value: "vaievolta", icon: "inverter" },
];

export const PAUSE_OPTIONS: SelectionOption<CoverPause>[] = [
  { label: "0s", name: "Sem pausa, 0s", value: "nenhuma" },
  { label: "0,8s", name: "Curta, 0,8s", value: "curta" },
  { label: "1,5s", name: "Padrão, 1,5s", value: "padrao" },
  { label: "2,5s", name: "Longa, 2,5s", value: "longa" },
];

const REPLACED_COLORS: Record<string, { name: string; value: string }> = {
  [theme.colors.surface]: { name: "Branco", value: "#FFFFFF" },
  [theme.colors.red]: { name: "Vermelho", value: LIVE_MODE.color },
  [theme.colors.green]: { name: "Verde", value: GALLERY_MODE.color },
  [theme.colors.blue]: { name: "Azul", value: RETROSPECTIVE_MODE.color },
};

export const PAPER_COLORS: ColorSwatch[] = CURATED_SWATCHES.colors.map(
  (color) => REPLACED_COLORS[color.value] ?? color,
);

const BRAND_NAMES = [
  "Ciano",
  "Magenta",
  "Amarelo",
  "Grafite",
  "Vermelho",
  "Verde",
  "Azul",
];

export const SYMBOL_COLORS: ColorSwatch[] = [
  ...BRAND_COLORS.map((value, index) => ({ name: BRAND_NAMES[index], value })),
  { name: "Papel claro", value: theme.colors.surface },
];
