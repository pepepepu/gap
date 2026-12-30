import type { Trim } from "../../constants/clipe";
import {
  ANALYSIS_STEP,
  type AutomaticDetection,
  type TargetSetup,
  type TraceMap,
} from "../../constants/rastro";
import { seekVideo, type ClipPlayer } from "../../utils/clipe";
import { releaseCanvas } from "../../utils/imagem";
import {
  createFrameReader,
  createVideoPainter,
  type FrameReader,
} from "../../utils/quadros";
import { createSceneReading, trackTargets } from "./alvo";
import { analyzeInSteps, getAnalysisSize, getAnalysisTimes } from "./analise";
import type { PixelFrames } from "./evidencia";
import { copyPixels } from "./pixels";
import { createPatchReader, getTargetRequests } from "./recortes";
import type { FrameStream } from "./quadros";

const READING_SHARE = 0.85;
const LAST_FRAME = 0.02;
const SEEK_MARGIN = 0.005;
const WORK_BUDGET = 24;
const MAX_FRAME_DELAY = 0.12;

const getReadingTime = ({ start, length }: Trim, timeMs: number) =>
  Math.min(
    Math.max(start, start + length - LAST_FRAME),
    start + timeMs / 1000 + SEEK_MARGIN,
  );

const pause = () => new Promise((resolve) => setTimeout(resolve, 0));

const createTurns = (signal: AbortSignal) => {
  let lastPause = performance.now();
  return async () => {
    if (performance.now() - lastPause > WORK_BUDGET) {
      await pause();
      lastPause = performance.now();
    }
    signal.throwIfAborted();
  };
};

interface AnalysisOptions {
  signal: AbortSignal;
  onProgress: (progress: number) => void;
}

const readTrim = async (
  player: ClipPlayer,
  trim: Trim,
  { signal, onProgress }: AnalysisOptions,
): Promise<PixelFrames> => {
  const { videoWidth, videoHeight } = player.video;
  const size = getAnalysisSize(videoWidth, videoHeight);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas indisponível");

  const frames: Uint8Array[] = [];
  const times = getAnalysisTimes(trim.length * 1000);
  const waitTurn = createTurns(signal);
  const reader = await createFrameReader(player, trim.start, signal);
  try {
    for (const time of times) {
      await waitTurn();
      await reader.read(getReadingTime(trim, time));
      reader.paint(context, { x: 0, y: 0, ...size });
      frames.push(
        copyPixels(context.getImageData(0, 0, size.width, size.height).data),
      );
      onProgress(frames.length / times.length);
    }
    return { ...size, frames };
  } finally {
    reader.dispose();
    releaseCanvas(canvas);
  }
};

const runSteps = async (
  steps: Generator<number, TraceMap>,
  { signal, onProgress }: AnalysisOptions,
) => {
  await pause();
  signal.throwIfAborted();
  let lastPause = performance.now();
  let result = steps.next();
  while (!result.done) {
    if (performance.now() - lastPause > WORK_BUDGET) {
      onProgress(result.value);
      await pause();
      signal.throwIfAborted();
      lastPause = performance.now();
    }
    result = steps.next();
  }
  onProgress(1);
  return result.value;
};

const splitProgress = ({ signal, onProgress }: AnalysisOptions) => ({
  reading: {
    signal,
    onProgress: (progress: number) => onProgress(progress * READING_SHARE),
  },
  working: {
    signal,
    onProgress: (progress: number) =>
      onProgress(READING_SHARE + progress * (1 - READING_SHARE)),
  },
});

export const analyzeVideo = async (
  player: ClipPlayer,
  trim: Trim,
  detection: AutomaticDetection,
  options: AnalysisOptions,
): Promise<TraceMap> => {
  const { reading, working } = splitProgress(options);
  const input = await readTrim(player, trim, reading);
  return runSteps(analyzeInSteps(input, detection), working);
};

const createVideoStream = (
  player: ClipPlayer,
  trim: Trim,
  signal: AbortSignal,
) => {
  const { video } = player;
  const size = { width: video.videoWidth, height: video.videoHeight };
  const patches = createPatchReader(size);
  const paintVideo = createVideoPainter(video);
  const waitTurn = createTurns(signal);
  let sequence: FrameReader | null = null;

  const seek = async (time: number) => {
    const shownTime = await seekVideo(video, time, signal);
    const isKnown =
      shownTime !== null &&
      shownTime <= time &&
      time - shownTime < MAX_FRAME_DELAY;
    return isKnown ? shownTime : null;
  };
  const stream: FrameStream = {
    ...size,
    step: ANALYSIS_STEP,
    count: getAnalysisTimes(trim.length * 1000).length,
    open: async (timeMs, mode) => {
      await waitTurn();
      const time =
        mode === "exata"
          ? trim.start + timeMs / 1000
          : getReadingTime(trim, timeMs);
      let shownTime: number | null;
      let paint = paintVideo;
      if (mode === "sequencial") {
        sequence ??= await createFrameReader(player, time, signal);
        shownTime = await sequence.read(time);
        paint = sequence.paint;
      } else shownTime = await seek(time);
      signal.throwIfAborted();
      const isKnown = shownTime !== null && shownTime !== time;
      return {
        time: isKnown ? ((shownTime ?? 0) - trim.start) * 1000 : timeMs,
        read: (regions) => patches.read(regions, paint),
      };
    },
  };
  return {
    stream,
    dispose: () => {
      sequence?.dispose();
      patches.dispose();
    },
  };
};

export const createTargetReader = (player: ClipPlayer, trim: Trim) => {
  const reading = createSceneReading();
  return {
    isFor: (other: ClipPlayer, { start, length }: Trim) =>
      player === other && start === trim.start && length === trim.length,
    track: async (
      targets: TargetSetup[],
      { signal, onProgress }: AnalysisOptions,
    ): Promise<TraceMap> => {
      const { stream, dispose } = createVideoStream(player, trim, signal);
      try {
        return await trackTargets(
          stream,
          getTargetRequests(targets, trim.start),
          reading,
          onProgress,
        );
      } finally {
        dispose();
      }
    },
  };
};

export type TargetReader = ReturnType<typeof createTargetReader>;
