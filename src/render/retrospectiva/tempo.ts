import {
  PACE_DURATION,
  PAUSE_DURATION,
  PLACEHOLDER_BLOCKS,
  type RetrospectiveScene,
} from "../../constants/retrospectiva";
import { shuffle } from "../../utils/aleatorio";
import { getCascadeSteps, getPulseSteps } from "./coreografia";

interface Timeline {
  steps: number;
  stepDuration: number;
}

const PULSE_BEAT = 2;

export const getImageCount = ({ photos }: RetrospectiveScene) =>
  photos.length || PLACEHOLDER_BLOCKS.length;

export const getCoverIndex = (scene: RetrospectiveScene) => {
  const index = scene.photos.findIndex(({ id }) => id === scene.coverId);
  return index >= 0 ? index : getImageCount(scene) - 1;
};

export const getSequence = (scene: RetrospectiveScene): number[] => {
  const indexes = Array.from(
    { length: getImageCount(scene) },
    (_, index) => index,
  );
  const cover = getCoverIndex(scene);

  if (scene.order === "vaievolta") {
    const path = [...indexes, ...indexes.slice(1, -1).reverse()];
    return path.at(-1) === cover ? path : [...path, cover];
  }

  const others = indexes.filter((index) => index !== cover);
  return [
    ...(scene.order === "aleatoria" ? shuffle(others, scene.seed) : others),
    cover,
  ];
};

export const getTimeline = (scene: RetrospectiveScene): Timeline => {
  const pace = PACE_DURATION[scene.pace];
  if (scene.model === "single") {
    return { steps: getSequence(scene).length, stepDuration: pace };
  }

  const cells = Number(scene.gridSize);
  const images = getImageCount(scene);
  return scene.choreography === "cascata"
    ? { steps: getCascadeSteps(cells, images), stepDuration: pace }
    : { steps: getPulseSteps(cells, images), stepDuration: pace * PULSE_BEAT };
};

export const obterDuracaoCicloMs = (scene: RetrospectiveScene) => {
  const { steps, stepDuration } = getTimeline(scene);
  return steps * stepDuration + PAUSE_DURATION[scene.coverPause];
};

const MIN_VIDEO_DURATION = 3000;

export const getVideoPlan = (scene: RetrospectiveScene) => {
  const cycle = obterDuracaoCicloMs(scene);
  const loops = Math.max(1, Math.ceil(MIN_VIDEO_DURATION / cycle));
  return { loops, duration: cycle * loops };
};

export const getStep = (scene: RetrospectiveScene, timeMs: number) => {
  const { steps, stepDuration } = getTimeline(scene);
  const time = timeMs % obterDuracaoCicloMs(scene);
  return Math.min(steps - 1, Math.floor(time / stepDuration));
};

export const getFinalTime = (scene: RetrospectiveScene) => {
  const { steps, stepDuration } = getTimeline(scene);
  return (steps - 1) * stepDuration;
};
