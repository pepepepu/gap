import type { ColorSwatch } from "./cores";
import { TRACE_MODE } from "./modos";
import type { SelectionOption } from "./opcoes";
import type {
  Detection,
  MarkColorMode,
  MarkSize,
  PulseState,
  TargetSize,
  TraceBackground,
  TraceFormat,
  TraceMark,
} from "./rastro";

export type TraceStyleTarget = "fundo" | "marcas" | "texto" | "grao";

export const TRACE_FORMAT_OPTIONS: SelectionOption<TraceFormat>[] = [
  { label: "9:16", name: "9:16, Story", value: "9:16" },
  { label: "4:5", name: "4:5, Feed", value: "4:5" },
  { label: "1:1", name: "1:1, Quadrado", value: "1:1" },
  { label: "16:9", name: "16:9, Paisagem", value: "16:9" },
];

export const DETECTION_OPTIONS: SelectionOption<Detection>[] = [
  { label: "Movimento", value: "movimento", icon: "pulso" },
  { label: "Escuros", value: "escuros", icon: "escuro" },
  { label: "Claros", value: "claros", icon: "claro" },
  { label: "Alvo", value: "alvo", icon: "rastro" },
];

export const TARGET_SIZE_OPTIONS: SelectionOption<TargetSize>[] = [
  { label: "P", name: "Pequena", value: "P" },
  { label: "M", name: "Média", value: "M" },
  { label: "G", name: "Grande", value: "G" },
];

export const MARK_OPTIONS: SelectionOption<TraceMark>[] = [
  { label: "Barras", value: "barras", symbolText: "/ /" },
  { label: "Colchetes", value: "colchetes", symbolText: "[ ]" },
  { label: "Mira", value: "mira", symbolText: "+" },
  { label: "Índice", value: "indice", symbolText: "01" },
  { label: "Palavra", value: "palavra", symbolText: "Aa" },
  { label: "Blocos", value: "blocos", symbolText: "■" },
];

export const MARK_SIZE_OPTIONS: SelectionOption<MarkSize>[] = [
  { label: "Por objeto", value: "objeto" },
  { label: "Fixo", value: "fixo" },
];

export const LINK_OPTIONS: SelectionOption<"ligadas" | "desligadas">[] = [
  { label: "Sim", name: "Mostrar conexões", value: "ligadas" },
  { label: "Não", name: "Ocultar conexões", value: "desligadas" },
];

export const TRACE_STYLE_OPTIONS: SelectionOption<TraceStyleTarget>[] = [
  { label: "Fundo", value: "fundo", icon: "corFixa" },
  { label: "Marcas", value: "marcas", icon: "simbolo" },
  { label: "Texto", value: "texto", icon: "texto" },
  { label: "Grão", value: "grao", icon: "efeitos" },
];

export const TRACE_BACKGROUND_OPTIONS: SelectionOption<TraceBackground>[] = [
  { label: "Vídeo", value: "video" },
  { label: "P&B", name: "Preto e branco", value: "pb" },
  { label: "Escurecido", value: "escurecido" },
  { label: "Vazado", value: "vazado" },
  { label: "Pulso", name: "Pulso, vazado com flash de vídeo", value: "pulso" },
];

export const PULSE_START_OPTIONS: SelectionOption<PulseState>[] = [
  { label: "Vazado", name: "Começar em vazado", value: "vazado" },
  { label: "Vídeo", name: "Começar em vídeo", value: "video" },
];

export const MARK_COLOR_OPTIONS: SelectionOption<MarkColorMode>[] = [
  { label: "Fixo", value: "fixo", icon: "corFixa" },
  { label: "Da mídia", value: "midia", icon: "imagem" },
  { label: "Aleatório", value: "aleatorio", icon: "embaralhar" },
];

const NEUTRALS: ColorSwatch[] = [
  { name: "Off-white", value: "#F2F2EC" },
  { name: "Grafite", value: "#141416" },
];

const ACCENTS: ColorSwatch[] = [
  { name: "Amarelo", value: TRACE_MODE.color },
  { name: "Ciano", value: "#00AEEF" },
  { name: "Vermelho", value: "#FF2A2A" },
  { name: "Verde", value: "#00B84C" },
  { name: "Azul", value: "#1A5CFF" },
];

export const TRACE_PAPER_COLORS: ColorSwatch[] = [
  ...NEUTRALS,
  { name: "Branco", value: "#FFFFFF" },
  ...ACCENTS,
  { name: "Magenta", value: "#EC008C" },
];

export const MARK_COLORS: ColorSwatch[] = [...ACCENTS, ...NEUTRALS];
