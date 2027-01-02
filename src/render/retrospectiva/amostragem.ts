import type { Trim } from "../../constants/clipe";
import {
  SAMPLE_RATE,
  type RetrospectiveScene,
} from "../../constants/retrospectiva";

const FRAME_DURATION = 1000 / SAMPLE_RATE;
const PRECISION = 0.001;

export const getSampleTimes = ({ start, length }: Trim) => {
  const count = Math.max(1, Math.floor(length * SAMPLE_RATE + PRECISION));
  return Array.from(
    { length: count },
    (_, index) => start + ((index + 0.5) * length) / count,
  );
};

export const getVideoTick = (timeMs: number) =>
  Math.floor(Math.max(0, timeMs) / FRAME_DURATION + PRECISION);

export const getVideoStart = (timeMs: number) =>
  getVideoTick(timeMs) * FRAME_DURATION;

export const getVideoFrame = (timeMs: number, frames: number) =>
  getVideoTick(timeMs) % frames;

export const isVideo = ({ photos }: RetrospectiveScene, index: number) =>
  Boolean(photos[index]?.frames);

export const countVideos = ({ photos }: Pick<RetrospectiveScene, "photos">) =>
  photos.filter(({ frames }) => frames !== null).length;
