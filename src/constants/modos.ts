export type Screen = "inicio" | "editor" | "retrospectiva";
export type ModeId = "live" | "galeria" | "retrospectiva";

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
  name: "Retrospectiva",
  delimiters: ["*", "*"],
  color: "#1A5CFF",
  detail: "2026",
};

export const MODES = [LIVE_MODE, GALLERY_MODE, RETROSPECTIVE_MODE];
