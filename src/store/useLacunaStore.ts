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
import type { ModeId, Screen } from "../constants/modos";
import type { ImageSource } from "../render/desenho";
import {
  PRESETS,
  type PresetId,
  type PresetSettings,
} from "../constants/estilos";
import { theme } from "../styles/theme";
import type { CameraFacing } from "../utils/camera";
import { createRandomPositions, getMaxCutouts } from "../utils/composicao";

interface LoadedImage {
  previewSource: ImageSource;
  imageFile: Blob;
  imageName: string;
  photoColors: string[];
}

export type LiveMode = "off" | "opening" | "live" | "captured";

interface LacunaState extends Composition {
  screen: Screen;
  lastMode: ModeId | null;
  previewSource: ImageSource | null;
  imageFile: Blob | null;
  imageName: string | null;
  photoColors: string[];
  liveMode: LiveMode;
  liveSource: HTMLCanvasElement | null;
  liveColors: string[];
  cameraFacing: CameraFacing;
  canSwitchCamera: boolean;
  savedPhotoView: PhotoView;
  isExporting: boolean;
  exportedArt: string | null;
  notice: string | null;
  isConfirmingExit: boolean;
  appliedTextSize: number | null;
  setScreen: (screen: Screen) => void;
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
  startLive: () => void;
  stopLive: () => void;
  capturePhoto: (liveColors: string[]) => void;
  switchCamera: () => void;
  setIsExporting: (status: boolean) => void;
  setExportedArt: (exportedArt: string | null) => void;
  setNotice: (notice: string | null) => void;
  setIsConfirmingExit: (isConfirmingExit: boolean) => void;
  randomizePositions: () => void;
  setPhotoView: (photoView: PhotoView) => void;
  setCutoutPosition: (index: number, position: Position) => void;
}

const LIVE_OFF = {
  liveMode: "off" as LiveMode,
  liveSource: null,
  liveColors: [],
  canSwitchCamera: false,
};

export const useLacunaStore = create<LacunaState>((set) => ({
  screen: "inicio",
  lastMode: null,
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
  ...LIVE_OFF,
  cameraFacing: "user",
  savedPhotoView: DEFAULT_PHOTO_VIEW,
  isExporting: false,
  exportedArt: null,
  notice: null,
  isConfirmingExit: false,
  appliedTextSize: null,
  cutoutPositions: createRandomPositions(),
  photoView: DEFAULT_PHOTO_VIEW,
  setScreen: (screen) =>
    set((state) => {
      if (screen === state.screen) return {};

      const isLeavingLive = state.screen === "live";
      const galleryView = isLeavingLive
        ? state.savedPhotoView
        : state.photoView;
      const isLive = screen === "live";
      return {
        screen,
        lastMode: screen === "inicio" ? state.lastMode : screen,
        notice: null,
        isConfirmingExit: false,
        exportedArt: null,
        ...LIVE_OFF,
        ...(isLive && { liveMode: "opening" }),
        savedPhotoView: galleryView,
        photoView: isLive ? DEFAULT_PHOTO_VIEW : galleryView,
      };
    }),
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
    set((state) => ({
      ...(image ?? {
        previewSource: null,
        imageFile: null,
        imageName: null,
        photoColors: [],
      }),
      ...(state.screen === "live"
        ? { savedPhotoView: DEFAULT_PHOTO_VIEW }
        : { photoView: DEFAULT_PHOTO_VIEW }),
    })),
  startLive: () => set({ ...LIVE_OFF, liveMode: "opening", notice: null }),
  stopLive: () => set(LIVE_OFF),
  capturePhoto: (liveColors) =>
    set((state) =>
      state.liveSource
        ? { liveMode: "captured", liveColors, notice: null }
        : {},
    ),
  switchCamera: () =>
    set((state) => ({
      cameraFacing: state.cameraFacing === "user" ? "environment" : "user",
      notice: null,
    })),
  setIsExporting: (status) => set({ isExporting: status }),
  setExportedArt: (exportedArt) => set({ exportedArt }),
  setNotice: (notice) => set({ notice }),
  setIsConfirmingExit: (isConfirmingExit) => set({ isConfirmingExit }),
  setPhotoView: (photoView) => set({ photoView }),
  randomizePositions: () => set({ cutoutPositions: createRandomPositions() }),
  setCutoutPosition: (index, position) =>
    set((state) => ({
      cutoutPositions: state.cutoutPositions.map((current, currentIndex) =>
        currentIndex === index ? position : current,
      ),
    })),
}));

export const selectSource = (state: LacunaState): ImageSource | null =>
  state.screen === "live" ? state.liveSource : state.previewSource;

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
