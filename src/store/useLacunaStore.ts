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
import { clampTrim, type Trim } from "../constants/clipe";
import type { ModeId, Screen } from "../constants/modos";
import type { ImageSource } from "../render/desenho";
import { createExamplePositions } from "../render/exemplo";
import {
  PRESETS,
  type PresetId,
  type PresetSettings,
} from "../constants/estilos";
import type { CameraFacing } from "../utils/camera";
import type { ClipPlayer, VideoClip } from "../utils/clipe";
import {
  createComposition,
  createRandomPositions,
  getMaxCutouts,
  pickComposition,
} from "../utils/composicao";

export interface LoadedMedia {
  previewSource: HTMLCanvasElement;
  mediaFile: Blob;
  mediaName: string;
  photoColors: string[];
  clip: VideoClip | null;
}

export type Processing = "midia" | "video" | null;

export type DraftStatus = "checking" | "empty" | "pending" | "saved" | "failed";

export type LiveMode =
  | "off"
  | "opening"
  | "live"
  | "recording"
  | "stopping"
  | "preparing"
  | "captured";

export type CaptureKind = "foto" | "video";

export interface Filmstrip {
  player: ClipPlayer;
  canvas: HTMLCanvasElement;
  isComplete: boolean;
}

export const DEFAULT_TAB = "estilo";
export const TRIM_TAB = "trecho";

interface LacunaState extends Composition {
  screen: Screen;
  activeTab: string;
  lastMode: ModeId | null;
  previewSource: ImageSource | null;
  mediaFile: Blob | null;
  mediaName: string | null;
  photoColors: string[];
  clip: VideoClip | null;
  liveMode: LiveMode;
  liveSource: HTMLCanvasElement | null;
  liveColors: string[];
  liveClip: VideoClip | null;
  recordingTime: number;
  captureKind: CaptureKind;
  filmstrip: Filmstrip | null;
  isScrubbing: boolean;
  cameraFacing: CameraFacing;
  canSwitchCamera: boolean;
  inactiveComposition: Composition;
  draftStatus: DraftStatus;
  processing: Processing;
  isExporting: boolean;
  exportedArt: string | null;
  notice: string | null;
  isConfirmingExit: boolean;
  appliedTextSize: number | null;
  setScreen: (screen: Screen) => void;
  setActiveTab: (activeTab: string) => void;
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
  setMedia: (media: LoadedMedia) => void;
  restoreDraft: (media: LoadedMedia, composition: Composition) => void;
  resumeClip: (media: LoadedMedia) => void;
  suspendClips: () => void;
  closeMedia: () => void;
  setTrim: (trim: Trim) => void;
  setMediaColors: (colors: string[]) => void;
  discardGallery: () => void;
  setDraftStatus: (draftStatus: DraftStatus) => void;
  startLive: () => void;
  stopLive: () => void;
  capturePhoto: (liveColors: string[]) => void;
  captureVideo: (media: LoadedMedia) => void;
  startRecording: () => void;
  stopRecording: () => void;
  setRecordingTime: (recordingTime: number) => void;
  setCaptureKind: (captureKind: CaptureKind) => void;
  setFilmstrip: (filmstrip: Filmstrip | null) => void;
  setIsScrubbing: (isScrubbing: boolean) => void;
  switchCamera: () => void;
  setProcessing: (processing: Processing) => void;
  setIsExporting: (status: boolean) => void;
  setExportedArt: (exportedArt: string | null) => void;
  setNotice: (notice: string | null) => void;
  setIsConfirmingExit: (isConfirmingExit: boolean) => void;
  randomizePositions: () => void;
  setPhotoView: (photoView: PhotoView) => void;
  setCutoutPosition: (index: number, position: Position) => void;
}

const NO_MEDIA = {
  previewSource: null,
  mediaFile: null,
  mediaName: null,
  photoColors: [],
  clip: null,
};

const LIVE_OFF = {
  liveMode: "off" as LiveMode,
  liveSource: null,
  liveColors: [],
  liveClip: null,
  recordingTime: 0,
  canSwitchCamera: false,
};

const suspendClip = ({ clip }: { clip: VideoClip | null }) =>
  clip ? { previewSource: null, clip: { ...clip, player: null } } : {};

export const selectIsRecording = ({ liveMode }: { liveMode: LiveMode }) =>
  liveMode === "recording" ||
  liveMode === "stopping" ||
  liveMode === "preparing";

const getUploadTab = (
  { activeTab }: { activeTab: string },
  { clip }: LoadedMedia,
) => {
  if (clip) return TRIM_TAB;
  return activeTab === TRIM_TAB ? DEFAULT_TAB : activeTab;
};

const getClipKey = ({ screen }: { screen: Screen }) =>
  screen === "live" ? "liveClip" : "clip";

export const useLacunaStore = create<LacunaState>((set) => ({
  screen: "inicio",
  activeTab: DEFAULT_TAB,
  lastMode: null,
  ...createComposition(createExamplePositions()),
  ...NO_MEDIA,
  ...LIVE_OFF,
  captureKind: "foto",
  filmstrip: null,
  isScrubbing: false,
  cameraFacing: "user",
  inactiveComposition: createComposition(),
  draftStatus: "checking",
  processing: null,
  isExporting: false,
  exportedArt: null,
  notice: null,
  isConfirmingExit: false,
  appliedTextSize: null,
  setScreen: (screen) =>
    set((state) => {
      if (screen === state.screen) return {};

      const isLive = screen === "live";
      const isSwitching = isLive || state.screen === "live";
      return {
        screen,
        activeTab: DEFAULT_TAB,
        lastMode: screen === "inicio" ? state.lastMode : screen,
        notice: null,
        isConfirmingExit: false,
        exportedArt: null,
        processing: null,
        isScrubbing: false,
        ...LIVE_OFF,
        ...suspendClip(state),
        ...(isLive && { liveMode: "opening" }),
        ...(isSwitching && {
          ...state.inactiveComposition,
          inactiveComposition: pickComposition(state),
        }),
        ...(isLive && { photoView: DEFAULT_PHOTO_VIEW }),
      };
    }),
  setActiveTab: (activeTab) => set({ activeTab }),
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
  setMedia: (media) =>
    set((state) => {
      const changes = {
        photoView: DEFAULT_PHOTO_VIEW,
        ...(!state.mediaFile && { cutoutPositions: createRandomPositions() }),
      };
      return {
        ...media,
        draftStatus: "pending",
        ...(state.screen === "live"
          ? {
              inactiveComposition: { ...state.inactiveComposition, ...changes },
            }
          : { ...changes, activeTab: getUploadTab(state, media) }),
      };
    }),
  restoreDraft: (media, composition) =>
    set((state) =>
      state.screen === "galeria" && !state.mediaFile
        ? { ...media, ...composition, draftStatus: "saved" }
        : {},
    ),
  resumeClip: ({ previewSource, clip }) => set({ previewSource, clip }),
  suspendClips: () =>
    set((state) => ({ ...suspendClip(state), liveClip: null })),
  closeMedia: () => set({ ...NO_MEDIA, draftStatus: "empty" }),
  setTrim: (trim) =>
    set((state) => {
      const key = getClipKey(state);
      const clip = state[key];
      return clip
        ? { [key]: { ...clip, ...clampTrim(clip.duration, trim) } }
        : {};
    }),
  setMediaColors: (colors) =>
    set((state) =>
      state.screen === "live"
        ? { liveColors: colors }
        : { photoColors: colors },
    ),
  discardGallery: () =>
    set({
      activeTab: DEFAULT_TAB,
      ...createComposition(createExamplePositions()),
      ...NO_MEDIA,
      draftStatus: "empty",
      notice: null,
    }),
  setDraftStatus: (draftStatus) =>
    set((state) => (state.draftStatus === draftStatus ? {} : { draftStatus })),
  startLive: () =>
    set({
      ...LIVE_OFF,
      activeTab: DEFAULT_TAB,
      liveMode: "opening",
      notice: null,
    }),
  stopLive: () => set(LIVE_OFF),
  capturePhoto: (liveColors) =>
    set((state) =>
      state.liveSource && state.liveMode === "live"
        ? { liveMode: "captured", liveColors, notice: null }
        : {},
    ),
  captureVideo: ({ clip, photoColors }) =>
    set((state) =>
      state.liveMode === "preparing"
        ? {
            liveMode: "captured",
            liveClip: clip,
            liveColors: photoColors,
            liveSource: null,
            recordingTime: 0,
            notice: null,
          }
        : {},
    ),
  startRecording: () =>
    set((state) =>
      state.liveMode === "live" && state.captureKind === "video"
        ? { liveMode: "recording", recordingTime: 0, notice: null }
        : {},
    ),
  stopRecording: () =>
    set((state) =>
      state.liveMode === "recording" ? { liveMode: "stopping" } : {},
    ),
  setRecordingTime: (recordingTime) => set({ recordingTime }),
  setCaptureKind: (captureKind) =>
    set((state) =>
      selectIsRecording(state) ? {} : { captureKind, notice: null },
    ),
  setFilmstrip: (filmstrip) => set({ filmstrip }),
  setIsScrubbing: (isScrubbing) =>
    set((state) => (state.isScrubbing === isScrubbing ? {} : { isScrubbing })),
  switchCamera: () =>
    set((state) =>
      selectIsRecording(state)
        ? {}
        : {
            cameraFacing:
              state.cameraFacing === "user" ? "environment" : "user",
            notice: null,
          },
    ),
  setProcessing: (processing) => set({ processing, isScrubbing: false }),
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
  state.screen === "live"
    ? (state.liveClip?.player?.frame ?? state.liveSource)
    : state.previewSource;

export const selectClip = (state: LacunaState): VideoClip | null =>
  state[getClipKey(state)];

export const selectIsBusy = (state: LacunaState) => state.processing !== null;

export const selectCanExport = (state: LacunaState) => {
  if (state.processing || selectClip(state)?.player === null) return false;
  return state.screen === "live"
    ? selectSource(state) !== null
    : state.screen === "galeria" && state.mediaFile !== null;
};

export const selectShowsExample = (state: LacunaState) =>
  state.screen === "galeria" &&
  state.mediaFile === null &&
  state.draftStatus !== "checking";

export const selectIsWaitingMedia = (state: LacunaState) =>
  state.screen === "galeria" &&
  (state.mediaFile === null
    ? state.draftStatus === "checking"
    : state.clip?.player === null);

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
