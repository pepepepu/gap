import { create } from "zustand";
import type { Trim } from "../constants/clipe";
import {
  DEFAULT_WORD,
  type Detection,
  type TargetSize,
  type TraceAnchor,
  type TraceMap,
  type TraceScene,
  type TraceSettings,
} from "../constants/rastro";
import { theme } from "../styles/theme";
import type { ClipPlayer } from "../utils/clipe";

type Processing = "analise" | "video";

export interface TraceClip extends Trim {
  player: ClipPlayer;
  duration: number;
  filmstrip: HTMLCanvasElement;
  dispose: () => void;
}

interface Analysis {
  detection: Detection;
  anchors: TraceAnchor[];
  targetSize: TargetSize;
  map: TraceMap;
  mediaColor: string | null;
}

interface RastroState extends TraceScene {
  detection: Detection;
  anchors: TraceAnchor[];
  targetSize: TargetSize;
  clip: TraceClip | null;
  map: TraceMap | null;
  processing: Processing | null;
  progress: number;
  isScrubbing: boolean;
  startProcessing: (processing: Processing) => boolean;
  finishProcessing: (processing: Processing) => void;
  setProgress: (progress: number) => void;
  setIsScrubbing: (isScrubbing: boolean) => void;
  updateSettings: (settings: Partial<TraceSettings>) => void;
  setAnalysis: (analysis: Analysis, clip?: TraceClip) => void;
  setTargetSize: (targetSize: TargetSize) => void;
  setAnchors: (anchors: TraceAnchor[], map: TraceMap) => void;
  reset: () => void;
}

export const useRastroStore = create<RastroState>((set, get) => ({
  detection: "movimento",
  anchors: [],
  targetSize: "M",
  clip: null,
  map: null,
  mediaColor: null,
  processing: null,
  progress: 0,
  isScrubbing: false,
  format: "9:16",
  mark: "barras",
  markSize: "objeto",
  word: DEFAULT_WORD,
  sensitivity: 60,
  maxTargets: 12,
  hasLinks: false,
  background: "video",
  paperColor: theme.colors.ink,
  markColorMode: "fixo",
  markColor: theme.colors.cyan,
  font: "mono",
  grain: 0,
  hasCaption: true,
  captionName: "",
  startProcessing: (processing) => {
    if (get().processing !== null) return false;
    set({ processing, progress: 0 });
    return true;
  },
  finishProcessing: (processing) => {
    if (get().processing === processing) set({ processing: null });
  },
  setProgress: (progress) => {
    const rounded = Math.round(progress * 100) / 100;
    if (get().progress !== rounded) set({ progress: rounded });
  },
  setIsScrubbing: (isScrubbing) => {
    if (get().isScrubbing !== isScrubbing) set({ isScrubbing });
  },
  updateSettings: (settings) => {
    if (get().processing === null) set(settings);
  },
  setAnalysis: (analysis, clip) => {
    const { clip: previous } = get();
    set({ ...analysis, ...(clip && { clip }) });
    if (clip && previous && previous.player !== clip.player) {
      previous.dispose();
    }
  },
  setTargetSize: (targetSize) => {
    if (get().processing === null) set({ targetSize });
  },
  setAnchors: (anchors, map) => {
    if (get().processing === null) set({ anchors, map });
  },
  reset: () => {
    const { clip } = get();
    set({
      clip: null,
      anchors: [],
      map: null,
      mediaColor: null,
      processing: null,
      progress: 0,
      isScrubbing: false,
    });
    clip?.dispose();
  },
}));

export const selectTraceScene = (state: RastroState): TraceScene => ({
  format: state.format,
  mark: state.mark,
  markSize: state.markSize,
  word: state.word,
  sensitivity: state.sensitivity,
  maxTargets: state.maxTargets,
  hasLinks: state.hasLinks,
  background: state.background,
  paperColor: state.paperColor,
  markColorMode: state.markColorMode,
  markColor: state.markColor,
  mediaColor: state.mediaColor,
  font: state.font,
  grain: state.grain,
  hasCaption: state.hasCaption,
  captionName: state.captionName,
});
