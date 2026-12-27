export interface Season {
  name: string;
  detail?: string;
  exitTitle: string;
  previewLabel: string;
  toolsLabel: string;
  videoLabel: string;
  captionSuffix: string;
  fileName: string;
  leftText: string;
  rightText: string;
}

const DUMP_YEAR = 2027;

export const RETROSPECTIVE_SEASON: Season = {
  name: "Retrospectiva",
  detail: "2026",
  exitTitle: "Sair da Retrospectiva?",
  previewLabel: "Prévia da retrospectiva",
  toolsLabel: "Ferramentas da retrospectiva",
  videoLabel: "Vídeo da retrospectiva",
  captionSuffix: "2026",
  fileName: "gap-retrospectiva-2026",
  leftText: "20",
  rightText: "26",
};

export const DUMP_SEASON: Season = {
  name: "Dump",
  exitTitle: "Sair do Dump?",
  previewLabel: "Prévia do dump",
  toolsLabel: "Ferramentas do dump",
  videoLabel: "Vídeo do dump",
  captionSuffix: "Dump",
  fileName: "gap-dump",
  leftText: "photo",
  rightText: "dump",
};

export const getSeason = (date: Date = new Date()): Season =>
  date.getFullYear() >= DUMP_YEAR ? DUMP_SEASON : RETROSPECTIVE_SEASON;

export const getTimeUntilDump = (date: Date = new Date()) =>
  new Date(DUMP_YEAR, 0, 1).getTime() - date.getTime();
