import type { FontId } from "./composicao";
import { DEFAULT_CAPTION_NAME } from "./retrospectiva";

export type TraceFormat = "9:16" | "4:5" | "1:1";
export type Detection = "movimento" | "escuros" | "claros";
export type TraceMark =
  "barras" | "colchetes" | "mira" | "indice" | "palavra" | "blocos";
export type MarkSize = "objeto" | "fixo";
export type TraceBackground = "video" | "pb" | "escurecido" | "vazado";
export type MarkColorMode = "fixo" | "midia" | "aleatorio";

export interface TraceTarget {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  area: number;
  score: number;
}

export interface TraceSample {
  time: number;
  targets: TraceTarget[];
}

export interface TraceMap {
  step: number;
  samples: TraceSample[];
}

export interface TraceSettings {
  format: TraceFormat;
  mark: TraceMark;
  markSize: MarkSize;
  word: string;
  sensitivity: number;
  maxTargets: number;
  hasLinks: boolean;
  background: TraceBackground;
  paperColor: string;
  markColorMode: MarkColorMode;
  markColor: string;
  font: FontId;
  grain: number;
  hasCaption: boolean;
  captionName: string;
}

export interface TraceScene extends TraceSettings {
  mediaColor: string | null;
}

export interface TraceSource {
  image: CanvasImageSource;
  width: number;
  height: number;
}

export const TRACE_SIZES: Record<
  TraceFormat,
  { width: number; height: number }
> = {
  "9:16": { width: 1080, height: 1920 },
  "4:5": { width: 1080, height: 1350 },
  "1:1": { width: 1080, height: 1080 },
};

export const ANALYSIS_SIZE = 176;
export const ANALYSIS_STEP = 1000 / 15;
export const SENSITIVITY_RANGE = { min: 0, max: 100, step: 5 };
export const TARGET_RANGE = { min: 1, max: 24 };
export const MAX_WORD = 16;
export const DEFAULT_WORD = "gap";
export const TRACE_FILE_NAME = "gap-rastro";

const TRACE_YEAR = "2027";

export const getTraceCaption = ({
  captionName,
}: Pick<TraceSettings, "captionName">) =>
  `${captionName.trim() || DEFAULT_CAPTION_NAME}[] · ${TRACE_YEAR}`;
