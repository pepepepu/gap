import {
  ANALYSIS_STEP,
  type TraceFocus,
  type TraceMap,
  type TraceSample,
} from "../../constants/rastro";
import { EXAMPLE_TRACKS } from "./mapaDeExemplo";

export const EXAMPLE_URL = `${import.meta.env.BASE_URL}rastro-demo.mp4`;
export const EXAMPLE_DURATION = 3800;
export const EXAMPLE_SIZE = { width: 540, height: 960 };
export const EXAMPLE_FOCUS: TraceFocus = { "16:9": 0.38 };
export const EXAMPLE_PALETTE = [
  "#9AB3C5",
  "#375B75",
  "#778999",
  "#E9E9E4",
  "#173A4C",
];

const BOX_SIZE = 4;
const SAMPLE_COUNT = Math.round(EXAMPLE_DURATION / ANALYSIS_STEP);

const createSamples = (): TraceSample[] => {
  const samples = Array.from(
    { length: SAMPLE_COUNT },
    (_, index): TraceSample => ({ time: index * ANALYSIS_STEP, targets: [] }),
  );
  const { width, height } = EXAMPLE_SIZE;
  EXAMPLE_TRACKS.forEach(({ id, score, first, boxes }) => {
    for (let index = 0; index < boxes.length; index += BOX_SIZE) {
      const [left, top, boxWidth, boxHeight] = boxes.slice(
        index,
        index + BOX_SIZE,
      );
      const w = boxWidth / width;
      const h = boxHeight / height;
      samples[first + index / BOX_SIZE].targets.push({
        id,
        x: left / width,
        y: top / height,
        w,
        h,
        area: w * h,
        score,
      });
    }
  });
  return samples;
};

export const EXAMPLE_MAP: TraceMap = {
  step: ANALYSIS_STEP,
  samples: createSamples(),
};
