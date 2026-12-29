import { clampTrim, FULL_TRIM, type Trim } from "../constants/clipe";
import type { Detection } from "../constants/rastro";
import { createExampleMap, EXAMPLE_COLOR } from "../render/rastro/exemplo";
import { analyzeVideo } from "../render/rastro/leitura";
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

const { getState } = useRastroStore;

let controller: AbortController | null = null;

export const cancelAnalysis = () => controller?.abort();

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

const analyzeClip = async (
  player: ClipPlayer,
  trim: Trim,
  detection: Detection,
  signal: AbortSignal,
) => {
  const { video, frame } = player;
  const map = await analyzeVideo(video, trim, detection, {
    signal,
    onProgress: getState().setProgress,
  });
  await seekVideo(video, trim.start, signal);
  copyVideoFrame(player, frame);
  signal.throwIfAborted();
  return { detection, map, mediaColor: extractMainColor(frame) };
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

export const showExample = (detection = getState().detection) => {
  const { setAnalysis } = getState();
  setAnalysis({
    detection,
    map: createExampleMap(detection),
    mediaColor: EXAMPLE_COLOR,
  });
};

export const loadTraceVideo = (file: File) =>
  runAnalysis(async (signal) => {
    if (!isVideoFile(file)) throw new Error("Arquivo sem vídeo");
    const { player, duration } = await openPlayer(file, signal);
    try {
      const trim = clampTrim(duration, FULL_TRIM);
      const { detection, setAnalysis } = getState();
      const analysis = await analyzeClip(player, trim, detection, signal);
      setAnalysis(analysis, createClip(player, duration, trim));
    } catch (error) {
      player.dispose();
      throw error;
    }
  }, OPEN_ERROR);

const reanalyzeClip = (clip: TraceClip, trim: Trim, detection: Detection) =>
  runAnalysis(
    async (signal) => {
      const analysis = await analyzeClip(clip.player, trim, detection, signal);
      getState().setAnalysis(analysis, { ...clip, ...trim });
    },
    ANALYSIS_ERROR,
    () => {
      if (getState().clip === clip) moveVideo(clip.player.video, clip.start);
    },
  );

export const applyTraceTrim = async (trim: Trim) => {
  const { clip, detection } = getState();
  if (clip) await reanalyzeClip(clip, trim, detection);
};

export const changeDetection = async (detection: Detection) => {
  const { clip, processing, detection: previous } = getState();
  if (processing !== null || detection === previous) return;
  if (clip) await reanalyzeClip(clip, clip, detection);
  else showExample(detection);
};
