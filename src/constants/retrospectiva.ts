import type { Trim, TrimLimits } from "./clipe";
import type { FontId } from "./composicao";
import { getSeason } from "./temporada";

export type Model = "single" | "grid" | "calendar";
export type GapSymbol = "[]" | "{}" | "**" | "()" | "//" | "nenhum";
export type Pace = "rapido" | "medio" | "lento";
export type GapRatio = "compacto" | "quadrado" | "retrato";
export type GridSize = "6" | "9" | "12";
export type Choreography = "cascata" | "pulso";
export type CalendarRhythm = "cascata" | "pulsando";
export type ColorMode = "fixo" | "foto" | "aleatorio";
export type PaperMode = ColorMode | "imagem";
export type Veil = "claro" | "escuro" | "nenhum";
export type PhotoOrder = "sequencia" | "aleatoria" | "vaievolta";
export type VideoDuration = "10" | "15" | "20";
export type CoverPause = "nenhuma" | "curta" | "padrao" | "longa";

export interface SampledClip extends Trim {
  file: Blob;
  duration: number;
}

export interface Framing {
  zoom: number;
  panX: number;
  panY: number;
}

export interface RetrospectivePhoto {
  id: number;
  name: string;
  source: HTMLCanvasElement;
  frames: HTMLCanvasElement[] | null;
  clip: SampledClip | null;
  framing: Framing;
  color: string;
  originalColor: string;
  lastModified: number;
  day: number | null;
  hasOwnDay: boolean;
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
  calendarMonth: number;
  calendarRhythm: CalendarRhythm;
  leftText: string;
  rightText: string;
  symbol: GapSymbol;
  paperMode: PaperMode;
  veil: Veil;
  paperColor: string;
  symbolMode: ColorMode;
  symbolColor: string | null;
  font: FontId;
  duration: VideoDuration;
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

export const VIDEO_SIZE = { width: 1080, height: 1920 };
export const STORY_MARGINS = { top: 250, bottom: 340, side: 60 };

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

export const MAX_FRAMING_ZOOM = 3;
export const DEFAULT_FRAMING: Framing = { zoom: 1, panX: 0, panY: 0 };

export const MAX_PHOTOS = 60;
export const MAX_VIDEOS = 8;
export const SAMPLE_LENGTH = 2.5;
export const SAMPLE_RATE = 10;
export const SAMPLE_LIMITS: TrimLimits = { min: 0.5, max: SAMPLE_LENGTH };
export const FIRST_SAMPLE: Trim = { start: 0, length: SAMPLE_LENGTH };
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

export const getCaption = (
  { captionName }: Pick<RetrospectiveSettings, "captionName">,
  date?: Date,
) =>
  `${captionName.trim() || DEFAULT_CAPTION_NAME}[] · ${getSeason(date).captionSuffix}`;
