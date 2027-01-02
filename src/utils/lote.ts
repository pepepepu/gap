import {
  MAX_PHOTOS,
  MAX_VIDEOS,
  SAMPLE_LENGTH,
  type RetrospectivePhoto,
  type RetrospectiveScene,
} from "../constants/retrospectiva";
import { getMonthDays } from "../constants/calendario";
import { isVideoFile } from "./clipe";

const VIDEO_WEIGHT = 8;
const SIZES = [
  { maxWeight: 30, photo: 1200, video: 720 },
  { maxWeight: 60, photo: 900, video: 540 },
  { maxWeight: Infinity, photo: 640, video: 432 },
];

type Item = Pick<RetrospectivePhoto, "frames">;

export interface ImportFailures {
  images: number;
  heics: number;
  videos: number;
}

const countItemVideos = (items: Item[]) =>
  items.filter(({ frames }) => frames !== null).length;

export const getItemSize = (items: Item[], kind: "photo" | "video") => {
  const weight = items.length + countItemVideos(items) * (VIDEO_WEIGHT - 1);
  return (SIZES.find(({ maxWeight }) => weight < maxWeight) ?? SIZES[2])[kind];
};

type Limits = Pick<RetrospectiveScene, "model" | "calendarMonth">;

export const getItemLimit = ({ model, calendarMonth }: Limits) =>
  model === "calendar" ? getMonthDays(calendarMonth) : MAX_PHOTOS;

export const getMediaHint = (limits: Limits) =>
  [
    `Até ${getItemLimit(limits)} fotos e vídeos (no máximo ${MAX_VIDEOS} vídeos).`,
    `De cada vídeo entram até ${SAMPLE_LENGTH.toLocaleString("pt-BR")}s, sem som, no trecho que você escolher.`,
    limits.model === "calendar"
      ? "Cada item preenche um dia do mês."
      : "O último item vira a capa final.",
  ].join(" ");

export const selectFiles = (files: File[], items: Item[], limit: number) => {
  let videos = countItemVideos(items);
  const allowed = files.filter((file) => {
    if (!isVideoFile(file)) return true;
    videos += 1;
    return videos <= MAX_VIDEOS;
  });
  const accepted = allowed.slice(0, Math.max(0, limit - items.length));
  return {
    accepted,
    excessVideos: files.length - allowed.length,
    excessItems: allowed.length - accepted.length,
  };
};

const describe = (count: number, one: string, many: string) =>
  count === 0 ? [] : [count === 1 ? `1 ${one}` : `${count} ${many}`];

export const getCalendarNotice = ({
  model,
  calendarMonth,
  photos,
}: Pick<RetrospectiveScene, "model" | "calendarMonth" | "photos">) => {
  const left = photos.filter(({ day }) => day === null).length;
  if (model !== "calendar" || left === 0) return null;
  const [text] = describe(left, "item ficou", "itens ficaram");
  return `O mês tem ${getMonthDays(calendarMonth)} dias: ${text} fora do calendário.`;
};

export const getImportNotice = (
  { excessItems, excessVideos }: { excessItems: number; excessVideos: number },
  { images, heics, videos }: ImportFailures,
  limit: number,
) =>
  [
    ...describe(excessItems, "ficou de fora.", "ficaram de fora.").map(
      (text) => `O limite é de ${limit} itens: ${text}`,
    ),
    ...describe(excessVideos, "ficou de fora.", "ficaram de fora.").map(
      (text) => `O limite é de ${MAX_VIDEOS} vídeos: ${text}`,
    ),
    ...describe(
      images,
      "arquivo não pôde ser aberto.",
      "arquivos não puderam ser abertos.",
    ),
    ...describe(
      heics,
      "foto está em HEIC, que este navegador não abre. Envie em JPG ou use o Safari.",
      "fotos estão em HEIC, que este navegador não abre. Envie em JPG ou use o Safari.",
    ),
    ...describe(
      videos,
      "vídeo não pôde ser aberto. Tente MP4 (H.264).",
      "vídeos não puderam ser abertos. Tente MP4 (H.264).",
    ),
  ].join(" ") || null;
