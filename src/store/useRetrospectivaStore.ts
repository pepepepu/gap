import { create } from "zustand";
import {
  MAX_PHOTOS,
  type RetrospectivePhoto,
  type RetrospectiveScene,
  type RetrospectiveSettings,
} from "../constants/retrospectiva";
import { theme } from "../styles/theme";
import { releaseCanvas } from "../utils/imagem";

interface RetrospectivaState extends RetrospectiveScene {
  updateSettings: (settings: Partial<RetrospectiveSettings>) => void;
  shuffleSeed: () => void;
  addPhoto: (
    photo: Pick<RetrospectivePhoto, "name" | "source" | "color">,
  ) => void;
  setPhotoColor: (id: number, color: string) => void;
  removePhoto: (id: number) => void;
  clearPhotos: () => void;
  setCover: (coverId: number) => void;
}

let lastPhotoId = 0;

const releasePhotos = (photos: RetrospectivePhoto[]) =>
  photos.forEach(({ source }) => releaseCanvas(source));

export const useRetrospectivaStore = create<RetrospectivaState>((set, get) => ({
  model: "single",
  gapRatio: "retrato",
  gridSize: "9",
  choreography: "cascata",
  photos: [],
  coverId: null,
  leftText: "20",
  rightText: "26",
  symbol: "{}",
  paperMode: "fixo",
  paperColor: theme.colors.background,
  symbolMode: "fixo",
  symbolColor: null,
  font: "mono",
  pace: "medio",
  order: "sequencia",
  coverPause: "padrao",
  seed: 26,
  hasCaption: true,
  updateSettings: (settings) => set(settings),
  shuffleSeed: () => set({ seed: Math.floor(Math.random() * 1000000) }),
  addPhoto: ({ name, source, color }) => {
    if (get().photos.length >= MAX_PHOTOS) {
      releaseCanvas(source);
      return;
    }
    lastPhotoId += 1;
    const photo = {
      id: lastPhotoId,
      name,
      source,
      color,
      originalColor: color,
    };
    set((state) => ({ photos: [...state.photos, photo] }));
  },
  setPhotoColor: (id, color) =>
    set((state) => ({
      photos: state.photos.map((photo) =>
        photo.id === id ? { ...photo, color } : photo,
      ),
    })),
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
  gapRatio: state.gapRatio,
  gridSize: state.gridSize,
  choreography: state.choreography,
  photos: state.photos,
  coverId: state.coverId,
  leftText: state.leftText,
  rightText: state.rightText,
  symbol: state.symbol,
  paperMode: state.paperMode,
  paperColor: state.paperColor,
  symbolMode: state.symbolMode,
  symbolColor: state.symbolColor,
  font: state.font,
  pace: state.pace,
  order: state.order,
  coverPause: state.coverPause,
  seed: state.seed,
  hasCaption: state.hasCaption,
});

export const selectCoverId = ({ photos, coverId }: RetrospectivaState) =>
  coverId ?? photos.at(-1)?.id ?? null;
