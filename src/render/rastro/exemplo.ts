import {
  ANALYSIS_STEP,
  type AutomaticDetection,
  type TargetSetup,
  type TraceMap,
  type TraceSource,
} from "../../constants/rastro";
import { releaseCanvas } from "../../utils/imagem";
import { trackTargets } from "./alvo";
import { analyzeFrames, getAnalysisSize, getAnalysisTimes } from "./analise";
import type { PixelFrames } from "./evidencia";
import { copyPixels } from "./pixels";
import { createPatchReader, getTargetRequests } from "./recortes";

export const EXAMPLE_DURATION = 8000;
export const EXAMPLE_COLOR = "#FF2A2A";
export const EXAMPLE_PALETTE = [
  EXAMPLE_COLOR,
  "#BDBDB3",
  "#141416",
  "#1A5CFF",
  "#FAFAF7",
];
export const EXAMPLE_SIZE = { width: 720, height: 1280 };
const STAGE_COLOR = "#BDBDB3";
const FLOOR_COLOR = "#ACACA2";
const TURN = Math.PI * 2;

interface ExampleObject {
  color: string;
  accent?: string;
  width: number;
  height: number;
  getPosition: (progress: number) => { x: number; y: number };
}

const cross = (progress: number, offset: number) =>
  -0.2 + ((((progress + offset) % 1) + 1) % 1) * 1.4;

const OBJECTS: ExampleObject[] = [
  {
    color: "#141416",
    accent: "#1A5CFF",
    width: 0.24,
    height: 0.14,
    getPosition: (progress) => ({
      x: cross(progress, 0.3),
      y: 0.33 + Math.sin(progress * TURN) * 0.02,
    }),
  },
  {
    color: "#FF2A2A",
    width: 0.16,
    height: 0.09,
    getPosition: (progress) => ({ x: cross(-progress, 0.72), y: 0.485 }),
  },
  {
    color: "#FAFAF7",
    accent: "#00B84C",
    width: 0.2,
    height: 0.13,
    getPosition: (progress) => ({
      x: 0.32 + Math.sin(progress * TURN) * 0.21,
      y: 0.64 + Math.cos(progress * TURN) * 0.02,
    }),
  },
  {
    color: "#1A5CFF",
    width: 0.1,
    height: 0.11,
    getPosition: (progress) => ({
      x: 0.82 + Math.sin(progress * TURN * 2) * 0.05,
      y: 0.58 - Math.cos(progress * TURN) * 0.11,
    }),
  },
  {
    color: "#FAFAF7",
    width: 0.1,
    height: 0.056,
    getPosition: (progress) => ({
      x: 0.6 + Math.cos(progress * TURN) * 0.25,
      y: 0.2 + Math.sin(progress * TURN) * 0.02,
    }),
  },
  {
    color: "#141416",
    width: 0.08,
    height: 0.045,
    getPosition: (progress) => ({ x: cross(progress, 0.85), y: 0.765 }),
  },
];

export const drawExample = (
  context: CanvasRenderingContext2D,
  timeMs: number,
  { width, height }: { width: number; height: number },
) => {
  const progress = (timeMs % EXAMPLE_DURATION) / EXAMPLE_DURATION;
  context.fillStyle = STAGE_COLOR;
  context.fillRect(0, 0, width, height);
  context.fillStyle = FLOOR_COLOR;
  context.fillRect(0, height * 0.76, width, height * 0.24);
  OBJECTS.forEach((object) => {
    const position = object.getPosition(progress);
    const objectWidth = object.width * width;
    const objectHeight = object.height * height;
    const x = position.x * width - objectWidth / 2;
    const y = position.y * height - objectHeight / 2;
    context.fillStyle = object.color;
    context.fillRect(x, y, objectWidth, objectHeight);
    if (!object.accent) return;
    context.fillStyle = object.accent;
    context.fillRect(
      x + objectWidth / 3,
      y + objectHeight / 2,
      objectWidth / 3,
      objectHeight / 4,
    );
  });
};

const readExample = (times: number[]): PixelFrames => {
  const size = getAnalysisSize(EXAMPLE_SIZE.width, EXAMPLE_SIZE.height);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas indisponível");
  const frames = times.map((time) => {
    drawExample(context, time, size);
    return copyPixels(context.getImageData(0, 0, size.width, size.height).data);
  });
  releaseCanvas(canvas);
  return { ...size, frames };
};

export const createExampleMap = (detection: AutomaticDetection): TraceMap =>
  analyzeFrames(readExample(getAnalysisTimes(EXAMPLE_DURATION)), detection);

export const createExampleSource = () => {
  const image = document.createElement("canvas");
  Object.assign(image, EXAMPLE_SIZE);
  const context = image.getContext("2d");
  const source: TraceSource = { image, ...EXAMPLE_SIZE };
  return {
    source,
    show: (timeMs: number) => {
      if (context) drawExample(context, timeMs, EXAMPLE_SIZE);
    },
    dispose: () => releaseCanvas(image),
  };
};

export const trackExampleTargets = async (
  targets: TargetSetup[],
  signal: AbortSignal,
  onProgress: (progress: number) => void,
): Promise<TraceMap> => {
  const { source, show, dispose } = createExampleSource();
  const reader = createPatchReader(EXAMPLE_SIZE);
  try {
    return await trackTargets(
      {
        ...EXAMPLE_SIZE,
        step: ANALYSIS_STEP,
        count: getAnalysisTimes(EXAMPLE_DURATION).length,
        open: async (time) => {
          await new Promise((resolve) => setTimeout(resolve, 0));
          signal.throwIfAborted();
          show(time);
          return {
            time,
            read: (regions) =>
              reader.read(regions, (context, { x, y, width, height }) =>
                context.drawImage(source.image, x, y, width, height),
              ),
          };
        },
      },
      getTargetRequests(targets, 0),
      undefined,
      onProgress,
    );
  } finally {
    reader.dispose();
    dispose();
  }
};

export type ExampleSource = ReturnType<typeof createExampleSource>;
