import type {
  RetrospectivePhoto,
  RetrospectiveScene,
} from "../constants/retrospectiva";

const createPhotos = (count: number): RetrospectivePhoto[] =>
  Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    name: `foto-${index + 1}`,
    source: {} as HTMLCanvasElement,
    color: "#141416",
    originalColor: "#141416",
  }));

export const createScene = (
  photoCount: number,
  settings: Partial<RetrospectiveScene> = {},
): RetrospectiveScene => ({
  model: "single",
  gapRatio: "retrato",
  gridSize: "9",
  choreography: "cascata",
  photos: createPhotos(photoCount),
  coverId: null,
  background: null,
  leftText: "20",
  rightText: "26",
  symbol: "{}",
  paperMode: "fixo",
  paperColor: "#F2F2EC",
  veil: "claro",
  symbolMode: "fixo",
  symbolColor: null,
  font: "mono",
  duration: "15",
  pace: "medio",
  order: "sequencia",
  coverPause: "padrao",
  seed: 26,
  hasCaption: true,
  captionName: "",
  grain: 0,
  ...settings,
});
