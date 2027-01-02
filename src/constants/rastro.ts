import type { FontId } from "./composicao";
import { DEFAULT_CAPTION_NAME } from "./retrospectiva";

export type TraceFormat = "9:16" | "4:5" | "1:1" | "16:9";
export type Detection = "movimento" | "escuros" | "claros" | "alvo";
export type AutomaticDetection = Exclude<Detection, "alvo">;
export type TargetSize = "P" | "M" | "G";
export type TraceMark =
  "barras" | "colchetes" | "mira" | "indice" | "palavra" | "blocos";
export type MarkSize = "objeto" | "fixo";
export type TraceBackground =
  "video" | "pb" | "escurecido" | "vazado" | "pulso";
export type PulseState = "vazado" | "video";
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

export interface TraceAnchor {
  time: number;
  x: number;
  y: number;
}

export interface TraceSample {
  time: number;
  targets: TraceTarget[];
}

export interface TargetSetup {
  id: number;
  size: TargetSize;
  anchors: TraceAnchor[];
  isTracked: boolean;
}

export interface TraceMap {
  step: number;
  hasFixedOrder?: boolean;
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
  pulseColor: string;
  pulseInterval: number;
  pulseFlash: number;
  pulseStart: PulseState;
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

export type TraceFocus = Partial<Record<TraceFormat, number>>;

export interface SourceFrame {
  width: number;
  height: number;
  focusY?: number;
}

export interface TraceSource extends SourceFrame {
  image: CanvasImageSource;
}

export const TRACE_SIZES: Record<
  TraceFormat,
  { width: number; height: number }
> = {
  "9:16": { width: 1080, height: 1920 },
  "4:5": { width: 1080, height: 1350 },
  "1:1": { width: 1080, height: 1080 },
  "16:9": { width: 1920, height: 1080 },
};

export const ANALYSIS_SIZE = 176;
export const MAX_TARGETS = 5;
export const MAX_ANCHORS = 24;
export const TARGET_WINDOWS: Record<TargetSize, number> = {
  P: 0.05,
  M: 0.1,
  G: 0.2,
};
export const ANALYSIS_STEP = 1000 / 15;
export const SENSITIVITY_RANGE = { min: 0, max: 100, step: 5 };
export const TARGET_RANGE = { min: 1, max: 24 };
export const MAX_WORD = 16;
export const DEFAULT_WORD = "gap";
export const PULSE_STEP = 100;
export const PULSE_INTERVAL_RANGE = { min: 500, max: 4000, step: PULSE_STEP };
export const PULSE_FLASH_RANGE = { min: 100, max: 2000, step: PULSE_STEP };
export const TRACE_FILE_NAME = "gap-rastro";

const TRACE_YEAR = "2027";

export const getTraceCaption = ({
  captionName,
}: Pick<TraceSettings, "captionName">) =>
  `${captionName.trim() || DEFAULT_CAPTION_NAME}[] · ${TRACE_YEAR}`;
