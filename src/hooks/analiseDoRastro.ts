import { clampTrim, FULL_TRIM, type Trim } from "../constants/clipe";
import {
  MAX_ANCHORS,
  TARGET_WINDOWS,
  type Detection,
  type TargetSize,
  type TraceAnchor,
  type TraceMap,
} from "../constants/rastro";
import {
  createExampleMap,
  createExampleTargetMap,
  EXAMPLE_COLOR,
} from "../render/rastro/exemplo";
import {
  analyzeVideo,
  createTargetReader,
  type TargetReader,
} from "../render/rastro/leitura";
import { useLacunaStore } from "../store/useLacunaStore";
import { useRastroStore, type TraceClip } from "../store/useRastroStore";
import {
  copyVideoFrame,
  isVideoFile,
  moveVideo,
  openPlayer,
  seekVideo,
  type ClipPlayer,
} from "../utils/clipe";
import { releaseCanvas } from "../utils/imagem";
import { createFilmstrip, drawFilmstrip } from "../utils/miniaturas";
import { extractMainColor } from "../utils/paleta";

const OPEN_ERROR =
  "Este navegador não conseguiu abrir o vídeo. Tente um arquivo MP4 (H.264).";
const ANALYSIS_ERROR =
  "Não foi possível analisar este trecho. O rastro anterior foi mantido.";
const EMPTY_MAP: TraceMap = { step: 1, samples: [] };
const SAME_MOMENT = 0.1;

const { getState } = useRastroStore;

let controller: AbortController | null = null;
let targetReader: TargetReader | null = null;

export const cancelAnalysis = () => controller?.abort();

export const releaseTargetReader = () => {
  targetReader = null;
};

const runAnalysis = async (
  work: (signal: AbortSignal) => Promise<void>,
  errorNotice: string,
  onFailure?: () => void,
) => {
  if (!getState().startProcessing("analise")) return;
  const { setNotice } = useLacunaStore.getState();
  const current = new AbortController();
  controller = current;
  setNotice(null);
  try {
    await work(current.signal);
  } catch {
    onFailure?.();
    if (!current.signal.aborted) setNotice(errorNotice);
  } finally {
    if (controller === current) {
      controller = null;
      getState().finishProcessing("analise");
    }
  }
};

interface AnalysisRequest {
  trim: Trim;
  detection: Detection;
  anchors: TraceAnchor[];
  targetSize: TargetSize;
}

const trackAnchors = async (
  { video }: ClipPlayer,
  { trim, anchors, targetSize }: AnalysisRequest,
  signal: AbortSignal,
) => {
  if (anchors.length === 0) return EMPTY_MAP;
  const reader = targetReader?.isFor(video, trim)
    ? targetReader
    : createTargetReader(video, trim);
  const map = await reader.track(anchors, TARGET_WINDOWS[targetSize], {
    signal,
    onProgress: getState().setProgress,
  });
  targetReader = reader;
  return map;
};

const analyzeClip = async (
  player: ClipPlayer,
  request: AnalysisRequest,
  signal: AbortSignal,
) => {
  const { video, frame } = player;
  const { trim, detection, anchors, targetSize } = request;
  if (detection !== "alvo") releaseTargetReader();
  const map =
    detection === "alvo"
      ? await trackAnchors(player, request, signal)
      : await analyzeVideo(video, trim, detection, {
          signal,
          onProgress: getState().setProgress,
        });
  await seekVideo(video, trim.start, signal);
  copyVideoFrame(player, frame);
  signal.throwIfAborted();
  return {
    detection,
    map,
    anchors,
    targetSize,
    mediaColor: extractMainColor(frame),
  };
};

const createClip = (
  player: ClipPlayer,
  duration: number,
  trim: Trim,
): TraceClip => {
  const thumbnails = new AbortController();
  const filmstrip = createFilmstrip();
  drawFilmstrip(filmstrip, player, thumbnails.signal).catch(() => undefined);
  return {
    ...trim,
    player,
    duration,
    filmstrip,
    dispose: () => {
      thumbnails.abort();
      releaseCanvas(filmstrip);
      player.dispose();
    },
  };
};

const createExample = (
  detection: Detection,
  anchors: TraceAnchor[],
  targetSize: TargetSize,
) => {
  if (detection !== "alvo") return createExampleMap(detection);
  return anchors.length > 0
    ? createExampleTargetMap(anchors, TARGET_WINDOWS[targetSize])
    : EMPTY_MAP;
};

export const showExample = (
  detection = getState().detection,
  anchors: TraceAnchor[] = [],
  targetSize = getState().targetSize,
) =>
  getState().setAnalysis({
    detection,
    anchors,
    targetSize,
    map: createExample(detection, anchors, targetSize),
    mediaColor: EXAMPLE_COLOR,
  });

export const loadTraceVideo = (file: File) =>
  runAnalysis(async (signal) => {
    if (!isVideoFile(file)) throw new Error("Arquivo sem vídeo");
    const { player, duration } = await openPlayer(file, signal);
    try {
      const trim = clampTrim(duration, FULL_TRIM);
      const { detection, targetSize, setAnalysis } = getState();
      const analysis = await analyzeClip(
        player,
        { trim, detection, targetSize, anchors: [] },
        signal,
      );
      releaseTargetReader();
      setAnalysis(analysis, createClip(player, duration, trim));
    } catch (error) {
      player.dispose();
      throw error;
    }
  }, OPEN_ERROR);

const reanalyzeClip = (
  clip: TraceClip,
  changes: Partial<AnalysisRequest>,
  viewTime?: number,
) =>
  runAnalysis(
    async (signal) => {
      const { detection, anchors, targetSize } = getState();
      const request = {
        trim: clip,
        detection,
        anchors,
        targetSize,
        ...changes,
      };
      const analysis = await analyzeClip(clip.player, request, signal);
      if (viewTime !== undefined) {
        await seekVideo(clip.player.video, viewTime, signal);
        signal.throwIfAborted();
      }
      const { start, length } = request.trim;
      getState().setAnalysis(analysis, { ...clip, start, length });
    },
    ANALYSIS_ERROR,
    () => {
      if (getState().clip === clip) {
        moveVideo(clip.player.video, viewTime ?? clip.start);
      }
    },
  );

const isInTrim = ({ start, length }: Trim, time: number) =>
  time >= start && time <= start + length;

export const applyTraceTrim = async (trim: Trim) => {
  const { clip, anchors } = getState();
  if (!clip) return;
  await reanalyzeClip(clip, {
    trim,
    anchors: anchors.filter(({ time }) => isInTrim(trim, time)),
  });
};

export const changeDetection = async (detection: Detection) => {
  const { clip, processing, detection: previous, anchors } = getState();
  if (processing !== null || detection === previous) return;
  if (clip) await reanalyzeClip(clip, { detection });
  else showExample(detection, anchors);
};

const updateTarget = async (
  anchors: TraceAnchor[],
  targetSize: TargetSize,
  viewTime?: number,
) => {
  const { clip, processing, detection } = getState();
  if (processing !== null || detection !== "alvo") return;
  if (clip) await reanalyzeClip(clip, { anchors, targetSize }, viewTime);
  else showExample(detection, anchors, targetSize);
};

export const markTarget = (anchor: TraceAnchor) => {
  const { anchors, targetSize } = getState();
  const others = anchors.filter(
    ({ time }) => Math.abs(time - anchor.time) > SAME_MOMENT,
  );
  const updated = [...others.slice(1 - MAX_ANCHORS), anchor].sort(
    (first, second) => first.time - second.time,
  );
  return updateTarget(updated, targetSize, anchor.time);
};

export const changeTargetSize = (targetSize: TargetSize) => {
  const state = getState();
  if (state.targetSize === targetSize) return;
  if (state.anchors.length === 0) state.setTargetSize(targetSize);
  else {
    void updateTarget(
      state.anchors,
      targetSize,
      state.clip?.player.video.currentTime,
    );
  }
};

export const clearTarget = () => {
  const { processing, setAnchors } = getState();
  if (processing === null) setAnchors([], EMPTY_MAP);
};
