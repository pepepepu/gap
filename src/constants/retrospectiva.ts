import type { FontId } from "./composicao";
import { RETROSPECTIVE_MODE } from "./modos";

export type Model = "single" | "grid";
export type GapSymbol = "[]" | "{}" | "**" | "()" | "<>" | "//";
export type Pace = "rapido" | "medio" | "lento";

export interface RetrospectivePhoto {
  id: number;
  name: string;
  source: HTMLCanvasElement;
}

export interface RetrospectiveSettings {
  model: Model;
  leftText: string;
  rightText: string;
  symbol: GapSymbol;
  paperColor: string;
  textColor: string;
  font: FontId;
  pace: Pace;
  hasCaption: boolean;
}

export interface RetrospectiveScene extends RetrospectiveSettings {
  photos: RetrospectivePhoto[];
  coverId: number | null;
}

export const RETROSPECTIVE_YEAR = RETROSPECTIVE_MODE.detail ?? "";

export const VIDEO_SIZE = { width: 1080, height: 1920 };

export const PACE_DURATION: Record<Pace, number> = {
  rapido: 85,
  medio: 120,
  lento: 180,
};
export const COVER_DURATION = 1300;

export const MAX_PHOTOS = 60;
export const MAX_SIDE_TEXT = 14;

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
