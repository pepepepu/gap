import { MIN_CALENDAR_MONTH } from "../constants/calendario";
import {
  DEFAULT_FRAMING,
  type RetrospectivePhoto,
  type RetrospectiveScene,
} from "../constants/retrospectiva";

export const createFrames = (count: number) =>
  Array.from({ length: count }, (): HTMLCanvasElement => ({}) as never);

const createPhotos = (
  count: number,
  videoIds: number[],
): RetrospectivePhoto[] =>
  Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    name: `foto-${index + 1}`,
    source: {} as HTMLCanvasElement,
    frames: videoIds.includes(index + 1) ? createFrames(25) : null,
    clip: null,
    framing: DEFAULT_FRAMING,
    color: "#141416",
    originalColor: "#141416",
    lastModified: 0,
    day: index + 1,
    hasOwnDay: false,
  }));

export const createScene = (
  photoCount: number,
  settings: Partial<RetrospectiveScene> = {},
  videoIds: number[] = [],
): RetrospectiveScene => ({
  model: "single",
  gapRatio: "retrato",
  gridSize: "9",
  choreography: "cascata",
  calendarMonth: MIN_CALENDAR_MONTH,
  calendarRhythm: "cascata",
  photos: createPhotos(photoCount, videoIds),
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
