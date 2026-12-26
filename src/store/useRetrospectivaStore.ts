import { create } from "zustand";
import {
  MAX_PHOTOS,
  type RetrospectivePhoto,
  type RetrospectiveScene,
  type RetrospectiveSettings,
} from "../constants/retrospectiva";
import { theme } from "../styles/theme";
import { getReadableColor } from "../utils/cor";
import { releaseCanvas } from "../utils/imagem";

interface RetrospectivaState extends RetrospectiveScene {
  updateSettings: (
    settings: Partial<Omit<RetrospectiveSettings, "paperColor" | "textColor">>,
  ) => void;
  setPaperColor: (paperColor: string) => void;
  addPhoto: (name: string, source: HTMLCanvasElement) => void;
  removePhoto: (id: number) => void;
  clearPhotos: () => void;
  setCover: (coverId: number) => void;
}

let lastPhotoId = 0;

const releasePhotos = (photos: RetrospectivePhoto[]) =>
  photos.forEach(({ source }) => releaseCanvas(source));

export const useRetrospectivaStore = create<RetrospectivaState>((set, get) => ({
  model: "single",
  photos: [],
  coverId: null,
  leftText: "20",
  rightText: "26",
  symbol: "{}",
  paperColor: theme.colors.background,
  textColor: theme.colors.ink,
  font: "mono",
  pace: "medio",
  hasCaption: true,
  updateSettings: (settings) => set(settings),
  setPaperColor: (paperColor) =>
    set({ paperColor, textColor: getReadableColor(paperColor) }),
  addPhoto: (name, source) => {
    if (get().photos.length >= MAX_PHOTOS) {
      releaseCanvas(source);
      return;
    }
    lastPhotoId += 1;
    const photo = { id: lastPhotoId, name, source };
    set((state) => ({ photos: [...state.photos, photo] }));
  },
  removePhoto: (id) => {
    const removed = get().photos.filter((photo) => photo.id === id);
    set((state) => ({
      photos: state.photos.filter((photo) => photo.id !== id),
      coverId: state.coverId === id ? null : state.coverId,
    }));
    releasePhotos(removed);
  },
  clearPhotos: () => {
    const { photos } = get();
    if (photos.length === 0) return;
    set({ photos: [], coverId: null });
    releasePhotos(photos);
  },
  setCover: (coverId) => set({ coverId }),
}));

export const selectScene = (state: RetrospectivaState): RetrospectiveScene => ({
  model: state.model,
  photos: state.photos,
  coverId: state.coverId,
  leftText: state.leftText,
  rightText: state.rightText,
  symbol: state.symbol,
  paperColor: state.paperColor,
  textColor: state.textColor,
  font: state.font,
  pace: state.pace,
  hasCaption: state.hasCaption,
});

export const selectCoverId = ({ photos, coverId }: RetrospectivaState) =>
  coverId ?? photos.at(-1)?.id ?? null;
