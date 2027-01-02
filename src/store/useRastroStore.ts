import { create } from "zustand";
import type { Trim } from "../constants/clipe";
import {
  DEFAULT_WORD,
  type Detection,
  type TargetSetup,
  type TargetSize,
  type TraceFocus,
  type TraceMap,
  type TraceScene,
  type TraceSettings,
} from "../constants/rastro";
import { fitPulse } from "../render/rastro/pulso";
import { TRACE_MODE } from "../constants/modos";
import { theme } from "../styles/theme";
import type { ClipPlayer } from "../utils/clipe";

type Processing = "analise" | "video";

export interface TraceMedia extends Trim {
  player: ClipPlayer;
  focus?: TraceFocus;
}

export interface TraceClip extends TraceMedia {
  duration: number;
  filmstrip: HTMLCanvasElement;
  dispose: () => void;
}

interface Analysis {
  detection: Detection;
  targets: TargetSetup[];
  map: TraceMap;
  mediaColor: string | null;
  mediaPalette: string[];
}

export interface RastroState extends TraceScene {
  detection: Detection;
  targets: TargetSetup[];
  selectedTarget: number | null;
  targetSize: TargetSize;
  viewTime: number;
  requestedTime: { time: number } | null;
  clip: TraceClip | null;
  example: TraceMedia | null;
  map: TraceMap | null;
  mediaPalette: string[];
  processing: Processing | null;
  progress: number;
  isScrubbing: boolean;
  startProcessing: (processing: Processing) => boolean;
  finishProcessing: (processing: Processing) => void;
  setProgress: (progress: number) => void;
  setIsScrubbing: (isScrubbing: boolean) => void;
  updateSettings: (settings: Partial<TraceSettings>) => void;
  setAnalysis: (analysis: Analysis, clip?: TraceClip) => void;
  setClip: (clip: TraceClip) => void;
  setExample: (example: TraceMedia) => void;
  setTargetSize: (targetSize: TargetSize) => void;
  setTargets: (targets: TargetSetup[], map?: TraceMap | null) => void;
  selectTarget: (id: number | null) => void;
  setViewTime: (time: number) => void;
  requestTime: (time: number) => void;
  reset: () => void;
}

export const useRastroStore = create<RastroState>((set, get) => ({
  detection: "movimento",
  targets: [],
  selectedTarget: null,
  targetSize: "M",
  viewTime: 0,
  requestedTime: null,
  clip: null,
  example: null,
  map: null,
  mediaColor: null,
  mediaPalette: [],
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
  pulseColor: theme.colors.background,
  pulseInterval: 1500,
  pulseFlash: 500,
  pulseStart: "vazado",
  markColorMode: "fixo",
  markColor: TRACE_MODE.color,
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
    if (get().processing !== null) return;
    set((state) => ({ ...settings, ...fitPulse({ ...state, ...settings }) }));
  },
  setAnalysis: (analysis, clip) => {
    const { clip: previous, example } = get();
    set({
      ...analysis,
      ...(clip && { clip, example: null }),
      ...(analysis.targets.length === 0 && { selectedTarget: null }),
    });
    if (clip && previous && previous.player !== clip.player) {
      previous.dispose();
    }
    if (clip) example?.player.dispose();
  },
  setClip: (clip) => set({ clip }),
  setExample: (example) => {
    const { clip, example: previous } = get();
    if (clip) {
      example.player.dispose();
      return;
    }
    set({ example });
    previous?.player.dispose();
  },
  setTargetSize: (targetSize) => {
    if (get().processing === null) set({ targetSize });
  },
  setTargets: (targets, map = get().map) => {
    const { processing, selectedTarget } = get();
    if (processing !== null) return;
    const isKept = targets.some(({ id }) => id === selectedTarget);
    set({ targets, map, selectedTarget: isKept ? selectedTarget : null });
  },
  selectTarget: (selectedTarget) => {
    if (get().processing === null) set({ selectedTarget });
  },
  setViewTime: (viewTime) => {
    if (get().viewTime !== viewTime) set({ viewTime });
  },
  requestTime: (time) => {
    if (get().processing === null) {
      set({ requestedTime: { time }, viewTime: time });
    }
  },
  reset: () => {
    const { clip, example } = get();
    set({
      clip: null,
      example: null,
      targets: [],
      selectedTarget: null,
      viewTime: 0,
      requestedTime: null,
      map: null,
      mediaColor: null,
      mediaPalette: [],
      processing: null,
      progress: 0,
      isScrubbing: false,
    });
    clip?.dispose();
    example?.player.dispose();
  },
}));

export const selectMedia = ({ clip, example }: RastroState) => clip ?? example;

export const selectHasChanges = ({ detection, targets }: RastroState) =>
  detection === "alvo" && targets.some(({ isTracked }) => !isTracked);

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
  pulseColor: state.pulseColor,
  pulseInterval: state.pulseInterval,
  pulseFlash: state.pulseFlash,
  pulseStart: state.pulseStart,
  markColorMode: state.markColorMode,
  markColor: state.markColor,
  mediaColor: state.mediaColor,
  font: state.font,
  grain: state.grain,
  hasCaption: state.hasCaption,
  captionName: state.captionName,
});
