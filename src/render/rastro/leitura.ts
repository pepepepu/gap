import type { Trim } from "../../constants/clipe";
import {
  TARGET_ANALYSIS_SIZE,
  type AutomaticDetection,
  type TraceAnchor,
  type TraceMap,
} from "../../constants/rastro";
import { seekVideo } from "../../utils/clipe";
import { releaseCanvas } from "../../utils/imagem";
import { trackTargetInSteps } from "./alvo";
import { analyzeInSteps, getAnalysisSize, getAnalysisTimes } from "./analise";
import type { PixelFrames } from "./evidencia";
import { copyPixels } from "./pixels";

const READING_SHARE = 0.85;
const LAST_FRAME = 0.02;
const SEEK_MARGIN = 0.005;
const WORK_BUDGET = 24;

const pause = () => new Promise((resolve) => setTimeout(resolve, 0));

interface AnalysisOptions {
  signal: AbortSignal;
  onProgress: (progress: number) => void;
}

const readTimes = async (
  video: HTMLVideoElement,
  times: number[],
  longSide: number | undefined,
  { signal, onProgress }: AnalysisOptions,
): Promise<PixelFrames> => {
  const size = getAnalysisSize(video.videoWidth, video.videoHeight, longSide);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas indisponível");

  const frames: Uint8Array[] = [];
  try {
    for (const time of times) {
      await seekVideo(video, time, signal);
      context.drawImage(video, 0, 0, size.width, size.height);
      frames.push(
        copyPixels(context.getImageData(0, 0, size.width, size.height).data),
      );
      onProgress(frames.length / times.length);
    }
    return { ...size, frames };
  } finally {
    releaseCanvas(canvas);
  }
};

const readTrim = (
  video: HTMLVideoElement,
  { start, length }: Trim,
  longSide: number | undefined,
  options: AnalysisOptions,
) => {
  const end = Math.max(start, start + length - LAST_FRAME);
  const times = getAnalysisTimes(length * 1000).map((time) =>
    Math.min(end, start + time / 1000 + SEEK_MARGIN),
  );
  return readTimes(video, times, longSide, options);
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
  video: HTMLVideoElement,
  trim: Trim,
  detection: AutomaticDetection,
  options: AnalysisOptions,
): Promise<TraceMap> => {
  const { reading, working } = splitProgress(options);
  const input = await readTrim(video, trim, undefined, reading);
  return runSteps(analyzeInSteps(input, detection), working);
};

export const createTargetReader = (video: HTMLVideoElement, trim: Trim) => {
  let input: PixelFrames | null = null;
  const seeds = new Map<number, Uint8Array>();

  return {
    isFor: (other: HTMLVideoElement, { start, length }: Trim) =>
      video === other && start === trim.start && length === trim.length,
    track: async (
      anchors: TraceAnchor[],
      windowShare: number,
      options: AnalysisOptions,
    ): Promise<TraceMap> => {
      const { reading, working } = splitProgress(options);
      const isReady = input !== null;
      input ??= await readTrim(video, trim, TARGET_ANALYSIS_SIZE, reading);
      const missing = anchors.filter(({ time }) => !seeds.has(time));
      const { frames } = await readTimes(
        video,
        missing.map(({ time }) => time),
        TARGET_ANALYSIS_SIZE,
        { signal: options.signal, onProgress: () => undefined },
      );
      missing.forEach(({ time }, index) => seeds.set(time, frames[index]));
      return runSteps(
        trackTargetInSteps({
          ...input,
          seeds: anchors.flatMap(({ time, x, y }) => {
            const pixels = seeds.get(time);
            return pixels
              ? [{ x, y, pixels, time: (time - trim.start) * 1000 }]
              : [];
          }),
          windowShare,
        }),
        isReady ? options : working,
      );
    },
  };
};

export type TargetReader = ReturnType<typeof createTargetReader>;
