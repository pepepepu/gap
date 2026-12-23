import { create } from "zustand";
import {
  DEFAULT_PHOTO_VIEW,
  type Composition,
  type Finish,
  type FontId,
  type Format,
  type Order,
  type Orientation,
  type PhotoView,
  type Position,
  type PrintEffect,
  type Separator,
  type Shape,
  type TextAlign,
} from "../constants/composicao";
import type { ImageSource } from "../render/desenho";
import {
  PRESETS,
  type PresetId,
  type PresetSettings,
} from "../constants/estilos";
import { theme } from "../styles/theme";
import { createRandomPositions, getMaxCutouts } from "../utils/composicao";

interface LoadedImage {
  previewSource: ImageSource;
  imageFile: Blob;
  imageName: string;
  photoColors: string[];
}

interface LacunaState extends Composition {
  previewSource: ImageSource | null;
  imageFile: Blob | null;
  imageName: string | null;
  photoColors: string[];
  isExporting: boolean;
  exportedArt: string | null;
  notice: string | null;
  appliedTextSize: number | null;
  setText: (text: string) => void;
  setFormat: (format: Format) => void;
  setOrientation: (orientation: Orientation) => void;
  setOrder: (order: Order) => void;
  setSeparator: (separator: Separator) => void;
  setShape: (shape: Shape) => void;
  setQuantity: (quantity: number) => void;
  setSize: (size: number) => void;
  setTextSize: (textSize: number) => void;
  setFont: (font: FontId) => void;
  setAlign: (align: TextAlign) => void;
  setFinish: (finish: Finish) => void;
  setGrain: (grain: number) => void;
  setPrint: (print: PrintEffect) => void;
  applyPreset: (id: PresetId) => void;
  setAppliedTextSize: (appliedTextSize: number) => void;
  setBgColor: (bgColor: string) => void;
  setTextColor: (textColor: string) => void;
  invertColors: () => void;
  setImage: (image: LoadedImage | null) => void;
  setIsExporting: (status: boolean) => void;
  setExportedArt: (exportedArt: string | null) => void;
  setNotice: (notice: string | null) => void;
  randomizePositions: () => void;
  setPhotoView: (photoView: PhotoView) => void;
  setCutoutPosition: (index: number, position: Position) => void;
}

export const useLacunaStore = create<LacunaState>((set) => ({
  text: "",
  format: "1x1",
  orientation: "vertical",
  order: "text-first",
  separator: "()",
  shape: "quadrado",
  quantity: 4,
  size: 40,
  textSize: 32,
  font: "mono",
  align: "center",
  finish: "limpo",
  grain: 0,
  print: "nenhum",
  bgColor: theme.colors.surface,
  textColor: theme.colors.ink,
  previewSource: null,
  imageFile: null,
  imageName: null,
  photoColors: [],
  isExporting: false,
  exportedArt: null,
  notice: null,
  appliedTextSize: null,
  cutoutPositions: createRandomPositions(),
  photoView: DEFAULT_PHOTO_VIEW,
  setText: (text) => set({ text }),
  setFormat: (format) => set({ format }),
  setOrientation: (orientation) => set({ orientation }),
  setOrder: (order) => set({ order }),
  setSeparator: (separator) => set({ separator }),
  setShape: (shape) => set({ shape }),
  setQuantity: (quantity) => set({ quantity }),
  setSize: (size) => set({ size }),
  setTextSize: (textSize) => set({ textSize }),
  setFont: (font) => set({ font }),
  setAlign: (align) => set({ align }),
  setFinish: (finish) => set({ finish }),
  setGrain: (grain) => set({ grain }),
  setPrint: (print) => set({ print }),
  applyPreset: (id) =>
    set(PRESETS.find((preset) => preset.id === id)?.settings ?? {}),
  setAppliedTextSize: (appliedTextSize) => set({ appliedTextSize }),
  setBgColor: (bgColor) => set({ bgColor }),
  setTextColor: (textColor) => set({ textColor }),
  invertColors: () =>
    set((state) => ({ bgColor: state.textColor, textColor: state.bgColor })),
  setImage: (image) =>
    set({
      ...(image ?? {
        previewSource: null,
        imageFile: null,
        imageName: null,
        photoColors: [],
      }),
      photoView: DEFAULT_PHOTO_VIEW,
    }),
  setIsExporting: (status) => set({ isExporting: status }),
  setExportedArt: (exportedArt) => set({ exportedArt }),
  setNotice: (notice) => set({ notice }),
  setPhotoView: (photoView) => set({ photoView }),
  randomizePositions: () => set({ cutoutPositions: createRandomPositions() }),
  setCutoutPosition: (index, position) =>
    set((state) => ({
      cutoutPositions: state.cutoutPositions.map((current, currentIndex) =>
        currentIndex === index ? position : current,
      ),
    })),
}));

export const selectMaxCutouts = (state: LacunaState) =>
  getMaxCutouts(state.text);

export const selectVisibleQuantity = (state: LacunaState) =>
  Math.min(state.quantity, selectMaxCutouts(state));

export const selectComposition = (state: LacunaState): Composition => ({
  text: state.text,
  format: state.format,
  orientation: state.orientation,
  order: state.order,
  separator: state.separator,
  shape: state.shape,
  quantity: selectVisibleQuantity(state),
  size: state.size,
  textSize: state.textSize,
  font: state.font,
  align: state.align,
  finish: state.finish,
  grain: state.grain,
  print: state.print,
  bgColor: state.bgColor,
  textColor: state.textColor,
  cutoutPositions: state.cutoutPositions,
  photoView: state.photoView,
});

const matchesPreset = (state: LacunaState, settings: PresetSettings) =>
  Object.entries(settings).every(
    ([key, value]) => state[key as keyof PresetSettings] === value,
  );

export const selectActivePreset = (state: LacunaState): PresetId | null =>
  PRESETS.find(({ settings }) => matchesPreset(state, settings))?.id ?? null;
