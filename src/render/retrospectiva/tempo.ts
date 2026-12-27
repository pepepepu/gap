import {
  PAUSE_DURATION,
  PLACEHOLDER_BLOCKS,
  type Pace,
  type RetrospectiveScene,
} from "../../constants/retrospectiva";
import { shuffle } from "../../utils/aleatorio";
import { getMinCascadeSteps, getMinPulseSteps } from "./coreografia";

interface Timeline {
  steps: number;
  stepDuration: number;
}

type Cadence = Record<Pace, number>;

const SINGLE_CADENCE: Cadence = { lento: 420, medio: 190, rapido: 110 };
const CASCADE_CADENCE: Cadence = { lento: 300, medio: 180, rapido: 100 };
const PULSE_CADENCE: Cadence = { lento: 640, medio: 400, rapido: 240 };
const PACE_RATIO: Cadence = { lento: 1, medio: 0.7, rapido: 0.5 };

export const getImageCount = ({ photos }: RetrospectiveScene) =>
  photos.length || PLACEHOLDER_BLOCKS.length;

export const getCoverIndex = (scene: RetrospectiveScene) => {
  const index = scene.photos.findIndex(({ id }) => id === scene.coverId);
  return index >= 0 ? index : getImageCount(scene) - 1;
};

export const obterDuracaoCicloMs = ({ duration }: RetrospectiveScene) =>
  Number(duration) * 1000;

const getActiveDuration = (scene: RetrospectiveScene) =>
  obterDuracaoCicloMs(scene) - PAUSE_DURATION[scene.coverPause];

const getStepDuration = (
  scene: RetrospectiveScene,
  minSteps: number,
  cadence: Cadence,
) => {
  const slowest = Math.min(cadence.lento, getActiveDuration(scene) / minSteps);
  return Math.min(cadence[scene.pace], slowest * PACE_RATIO[scene.pace]);
};

const getStepCount = (scene: RetrospectiveScene): number => {
  const active = getActiveDuration(scene);
  const images = getImageCount(scene);
  if (scene.model === "single") {
    const target = getStepDuration(scene, images, SINGLE_CADENCE);
    return Math.max(images, Math.round(active / target));
  }

  const cells = Number(scene.gridSize);
  if (scene.choreography === "cascata") {
    const minSteps = getMinCascadeSteps(cells, images);
    const target = getStepDuration(scene, minSteps, CASCADE_CADENCE);
    return Math.max(minSteps, Math.round(active / target));
  }
  const minSteps = getMinPulseSteps(cells, images);
  const target = getStepDuration(scene, minSteps, PULSE_CADENCE);
  const changes = Math.round((active / target - 1) / 2);
  return Math.max(minSteps, changes * 2 + 1);
};

export const getTimeline = (scene: RetrospectiveScene): Timeline => {
  const steps = getStepCount(scene);
  return { steps, stepDuration: getActiveDuration(scene) / steps };
};

const modulo = (value: number, size: number) => ((value % size) + size) % size;

const bounce = (position: number, size: number) => {
  if (size <= 1) return 0;
  const index = modulo(position, (size - 1) * 2);
  return index < size ? index : (size - 1) * 2 - index;
};

const createBouncingSequence = (
  images: number,
  cover: number,
  steps: number,
) => {
  const last = images - 1;
  const isNearEnd = cover >= last - cover;
  const passage = images + Math.min(cover, last - cover);
  if (steps >= passage) {
    const end = isNearEnd ? last * 2 - cover : cover;
    return Array.from({ length: steps }, (_, step) =>
      bounce(end + step - (steps - 1), images),
    );
  }

  const others = Array.from({ length: images }, (_, index) => index).filter(
    (index) => index !== cover,
  );
  return Array.from({ length: steps }, (_, step) =>
    step === steps - 1
      ? cover
      : others[bounce(others.length - 1 + step - (steps - 2), others.length)],
  );
};

const createOrder = (scene: RetrospectiveScene): number[] => {
  const cover = getCoverIndex(scene);
  const others = Array.from(
    { length: getImageCount(scene) },
    (_, index) => index,
  ).filter((index) => index !== cover);
  return [
    ...(scene.order === "aleatoria" ? shuffle(others, scene.seed) : others),
    cover,
  ];
};

export const getSequence = (scene: RetrospectiveScene): number[] => {
  const images = getImageCount(scene);
  if (scene.model === "grid") {
    const order = createOrder(scene);
    if (scene.order !== "vaievolta") return order;
    const others = order.slice(0, -1);
    return [...others, ...others.slice(1, -1).reverse(), ...order.slice(-1)];
  }

  const steps = getStepCount(scene);
  if (scene.order === "vaievolta") {
    return createBouncingSequence(images, getCoverIndex(scene), steps);
  }
  const order = createOrder(scene);
  return Array.from(
    { length: steps },
    (_, step) => order[modulo(step - steps, images)],
  );
};

export const getStep = (scene: RetrospectiveScene, timeMs: number) => {
  const { steps, stepDuration } = getTimeline(scene);
  const time = timeMs % obterDuracaoCicloMs(scene);
  return Math.min(steps - 1, Math.floor(time / stepDuration));
};

export const getFinalTime = (scene: RetrospectiveScene) => {
  const { steps, stepDuration } = getTimeline(scene);
  return (steps - 0.5) * stepDuration;
};
