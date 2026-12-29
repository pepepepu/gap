import type { Trim } from "../../constants/clipe";
import type { Detection, TraceMap } from "../../constants/rastro";
import { seekVideo } from "../../utils/clipe";
import { releaseCanvas } from "../../utils/imagem";
import { analyzeInSteps, getAnalysisSize, getAnalysisTimes } from "./analise";
import { copyPixels } from "./evidencia";

const READING_SHARE = 0.85;
const LAST_FRAME = 0.02;
const SEEK_MARGIN = 0.005;
const WORK_BUDGET = 24;

const pause = () => new Promise((resolve) => setTimeout(resolve, 0));

interface AnalysisOptions {
  signal: AbortSignal;
  onProgress: (progress: number) => void;
}

const readFrames = async (
  video: HTMLVideoElement,
  { start, length }: Trim,
  { signal, onProgress }: AnalysisOptions,
) => {
  const size = getAnalysisSize(video.videoWidth, video.videoHeight);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas indisponível");

  const frames: Uint8Array[] = [];
  const times = getAnalysisTimes(length * 1000);
  const end = Math.max(start, start + length - LAST_FRAME);
  try {
    for (const time of times) {
      await seekVideo(
        video,
        Math.min(end, start + time / 1000 + SEEK_MARGIN),
        signal,
      );
      context.drawImage(video, 0, 0, size.width, size.height);
      frames.push(
        copyPixels(context.getImageData(0, 0, size.width, size.height).data),
      );
      onProgress((frames.length / times.length) * READING_SHARE);
    }
    return { ...size, frames };
  } finally {
    releaseCanvas(canvas);
  }
};

export const analyzeVideo = async (
  video: HTMLVideoElement,
  trim: Trim,
  detection: Detection,
  options: AnalysisOptions,
): Promise<TraceMap> => {
  const { signal, onProgress } = options;
  const input = await readFrames(video, trim, options);
  await pause();
  signal.throwIfAborted();

  const steps = analyzeInSteps(input, detection);
  let lastPause = performance.now();
  let result = steps.next();
  while (!result.done) {
    if (performance.now() - lastPause > WORK_BUDGET) {
      onProgress(READING_SHARE + result.value * (1 - READING_SHARE));
      await pause();
      signal.throwIfAborted();
      lastPause = performance.now();
    }
    result = steps.next();
  }
  onProgress(1);
  return result.value;
};
