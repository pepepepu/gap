import {
  ANALYSIS_SIZE,
  ANALYSIS_STEP,
  type AutomaticDetection,
  type TraceMap,
} from "../../constants/rastro";
import { createEvidenceReader, type PixelFrames } from "./evidencia";
import { trackRegions } from "./rastreamento";
import { findRegions, type Region } from "./regioes";

export const getAnalysisTimes = (durationMs: number, step = ANALYSIS_STEP) =>
  Array.from(
    { length: Math.max(2, Math.floor(durationMs / step + 0.001) + 1) },
    (_, index) => index * step,
  );

export const getAnalysisSize = (
  width: number,
  height: number,
  longSide = ANALYSIS_SIZE,
) => {
  const scale = longSide / Math.max(width, height);
  return {
    width: Math.max(8, Math.round(width * scale)),
    height: Math.max(8, Math.round(height * scale)),
  };
};

export function* analyzeInSteps(
  input: PixelFrames,
  detection: AutomaticDetection,
  step = ANALYSIS_STEP,
): Generator<number, TraceMap> {
  const { frames, width, height } = input;
  const { options, read, isMoving } = createEvidenceReader(input, detection);
  const detections: Region[][] = [];
  for (let index = 0; index < frames.length; index += 1) {
    const regions = findRegions(read(index), width, height, options);
    detections.push(
      isMoving ? regions.filter((region) => isMoving(region, index)) : regions,
    );
    yield (index + 1) / frames.length;
  }
  return trackRegions(detections, width, height, step);
}

export const analyzeFrames = (
  input: PixelFrames,
  detection: AutomaticDetection,
  step?: number,
): TraceMap => {
  const steps = analyzeInSteps(input, detection, step);
  let result = steps.next();
  while (!result.done) result = steps.next();
  return result.value;
};
