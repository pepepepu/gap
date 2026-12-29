import type { FontId } from "./composicao";
import type { Framing, GapSymbol } from "./retrospectiva";

export type IndexFormat = "9:16" | "4:5";
export type IndexPrefix = "numerico" | "meses" | "nenhum";
export type IndexSymbolMode = "fixo" | "foto";

export interface IndexPhoto {
  name: string;
  source: HTMLCanvasElement;
  color: string;
}

export interface IndexItem {
  id: number;
  text: string;
  block: number;
  photo: IndexPhoto | null;
  framing: Framing;
  color: string | null;
}

export interface IndexSettings {
  format: IndexFormat;
  prefix: IndexPrefix;
  symbol: GapSymbol;
  font: FontId;
  hasTitle: boolean;
  title: string;
  hasCaption: boolean;
  captionName: string;
  captionYear: string;
  paperColor: string;
  symbolMode: IndexSymbolMode;
  symbolColor: string | null;
  grain: number;
}

export interface IndexScene extends IndexSettings {
  items: IndexItem[];
}

export const MIN_ITEMS = 2;
export const MAX_ITEMS = 12;
export const MAX_ITEM_TEXT = 22;
export const MAX_INDEX_TITLE = 24;
export const MAX_CAPTION_YEAR = 7;
export const DEFAULT_INDEX_TITLE = "ÍNDICE";
export const DEFAULT_CAPTION_YEAR = "2027";
export const INDEX_FILE_NAME = "gap-indice.png";

export const INDEX_SIZES: Record<
  IndexFormat,
  { width: number; height: number }
> = {
  "9:16": { width: 1080, height: 1920 },
  "4:5": { width: 1080, height: 1350 },
};

const MONTHS = [
  "JAN",
  "FEV",
  "MAR",
  "ABR",
  "MAI",
  "JUN",
  "JUL",
  "AGO",
  "SET",
  "OUT",
  "NOV",
  "DEZ",
];

export const getItemNumber = (index: number) =>
  String(index + 1).padStart(2, "0");

export const getPrefix = (prefix: IndexPrefix, index: number) => {
  if (prefix === "nenhum") return "";
  return prefix === "meses" ? MONTHS[index] : getItemNumber(index);
};
