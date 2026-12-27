import type { FontId } from "./composicao";
import { RETROSPECTIVE_MODE } from "./modos";

export type Model = "single" | "grid";
export type GapSymbol = "[]" | "{}" | "**" | "()" | "//" | "nenhum";
export type Pace = "rapido" | "medio" | "lento";
export type GapRatio = "compacto" | "quadrado" | "retrato";
export type GridSize = "6" | "9" | "12";
export type Choreography = "cascata" | "pulso";
export type ColorMode = "fixo" | "foto" | "aleatorio";
export type PaperMode = ColorMode | "imagem";
export type Veil = "claro" | "escuro" | "nenhum";
export type PhotoOrder = "sequencia" | "aleatoria" | "vaievolta";
export type CoverPause = "nenhuma" | "curta" | "padrao" | "longa";

export interface RetrospectivePhoto {
  id: number;
  name: string;
  source: HTMLCanvasElement;
  color: string;
  originalColor: string;
}

export interface BackgroundImage {
  source: HTMLCanvasElement;
  color: string;
  photoId: number | null;
}

export interface RetrospectiveSettings {
  model: Model;
  gapRatio: GapRatio;
  gridSize: GridSize;
  choreography: Choreography;
  leftText: string;
  rightText: string;
  symbol: GapSymbol;
  paperMode: PaperMode;
  veil: Veil;
  paperColor: string;
  symbolMode: ColorMode;
  symbolColor: string | null;
  font: FontId;
  pace: Pace;
  order: PhotoOrder;
  coverPause: CoverPause;
  seed: number;
  hasCaption: boolean;
  captionName: string;
  grain: number;
}

export interface RetrospectiveScene extends RetrospectiveSettings {
  photos: RetrospectivePhoto[];
  coverId: number | null;
  background: BackgroundImage | null;
}

export const RETROSPECTIVE_YEAR = RETROSPECTIVE_MODE.detail ?? "";

export const VIDEO_SIZE = { width: 1080, height: 1920 };
export const STORY_MARGINS = { top: 250, bottom: 340, side: 60 };

export const PACE_DURATION: Record<Pace, number> = {
  rapido: 85,
  medio: 120,
  lento: 180,
};
export const PAUSE_DURATION: Record<CoverPause, number> = {
  nenhuma: 0,
  curta: 800,
  padrao: 1500,
  longa: 2500,
};

export const BRAND_COLORS = [
  "#00AEEF",
  "#EC008C",
  "#FFD600",
  "#141416",
  "#FF2A2A",
  "#00B84C",
  "#1A5CFF",
];

export const MAX_PHOTOS = 60;
export const MAX_SIDE_TEXT = 28;
export const MAX_CAPTION_NAME = 18;
export const DEFAULT_CAPTION_NAME = "gap";

export const PLACEHOLDER_BLOCKS: [string, string][] = [
  ["#141416", "#1A5CFF"],
  ["#1A5CFF", "#141416"],
  ["#FF2A2A", "#1A5CFF"],
  ["#00B84C", "#FF2A2A"],
  ["#00AEEF", "#00B84C"],
  ["#D8D8D0", "#00AEEF"],
  ["#D8D8D0", "#00B84C"],
  ["#00AEEF", "#D8D8D0"],
  ["#00B84C", "#00AEEF"],
  ["#FF2A2A", "#00B84C"],
  ["#1A5CFF", "#FF2A2A"],
  ["#1A5CFF", "#D8D8D0"],
];

export const getCaption = ({
  captionName,
}: Pick<RetrospectiveSettings, "captionName">) =>
  `${captionName.trim() || DEFAULT_CAPTION_NAME}[] · ${RETROSPECTIVE_YEAR}`;
