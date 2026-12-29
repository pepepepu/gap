import { RETROSPECTIVE_SEASON, type Season } from "./temporada";

export type ModeId = "live" | "galeria" | "retrospectiva" | "rastro";
export type Screen = "inicio" | ModeId;

export interface Mode {
  id: ModeId;
  name: string;
  delimiters: [string, string];
  color: string;
  detail?: string;
}

export const LIVE_MODE: Mode = {
  id: "live",
  name: "Live",
  delimiters: ["{", "}"],
  color: "#FF2A2A",
};

export const GALLERY_MODE: Mode = {
  id: "galeria",
  name: "Galeria",
  delimiters: ["[", "]"],
  color: "#00B84C",
};

export const RETROSPECTIVE_MODE: Mode = {
  id: "retrospectiva",
  name: RETROSPECTIVE_SEASON.name,
  delimiters: ["*", "*"],
  color: "#1A5CFF",
  detail: RETROSPECTIVE_SEASON.detail,
};

export const TRACE_MODE: Mode = {
  id: "rastro",
  name: "Rastro",
  delimiters: ["/", "/"],
  color: "#00AEEF",
};

export const getRetrospectiveMode = ({ name, detail }: Season): Mode => ({
  ...RETROSPECTIVE_MODE,
  name,
  detail,
});

export const getModes = (season: Season): Mode[] => [
  LIVE_MODE,
  GALLERY_MODE,
  getRetrospectiveMode(season),
  TRACE_MODE,
];
