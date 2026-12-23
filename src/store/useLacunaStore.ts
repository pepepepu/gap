import { create } from "zustand";
import {
  DEFAULT_PHOTO_VIEW,
  type Composition,
  type FontId,
  type Format,
  type Order,
  type Orientation,
  type PhotoView,
  type Position,
  type Separator,
  type Shape,
  type TextAlign,
} from "../constants/composicao";
import type { ImageSource } from "../render/desenho";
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
  textSize: 16,
  font: "mono",
  align: "center",
  bgColor: theme.colors.surface,
  textColor: theme.colors.ink,
  previewSource: null,
  imageFile: null,
  imageName: null,
  photoColors: [],
  isExporting: false,
  exportedArt: null,
  notice: null,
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
  bgColor: state.bgColor,
  textColor: state.textColor,
  cutoutPositions: state.cutoutPositions,
  photoView: state.photoView,
});
