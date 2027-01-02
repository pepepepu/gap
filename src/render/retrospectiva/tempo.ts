import {
  PAUSE_DURATION,
  PLACEHOLDER_BLOCKS,
  type Pace,
  type RetrospectiveScene,
} from "../../constants/retrospectiva";
import { shuffle } from "../../utils/aleatorio";
import { countVideos, getVideoTick, isVideo } from "./amostragem";
import { getMinCascadeSteps, getMinPulseSteps } from "./coreografia";
import {
  getCalendarDays,
  getCalendarSequence,
  getMinCalendarSteps,
} from "./ritmoDoCalendario";
import { createHeldSequence, getRunStart } from "./sequencia";

interface Timeline {
  steps: number;
  stepDuration: number;
}

type Cadence = Record<Pace, number>;

const SINGLE_CADENCE: Cadence = { lento: 420, medio: 190, rapido: 110 };
const CASCADE_CADENCE: Cadence = { lento: 300, medio: 180, rapido: 100 };
const PULSE_CADENCE: Cadence = { lento: 640, medio: 400, rapido: 240 };
const CALENDAR_CASCADE_CADENCE: Cadence = {
  lento: 1200,
  medio: 750,
  rapido: 400,
};
const MIN_VIDEO_TIME = 1000;
const MIN_PHOTO_TIME = 100;
const MAX_VIDEO_STEP = 200;
const PACE_RATIO: Cadence = { lento: 1, medio: 0.7, rapido: 0.5 };

export const getImageCount = (scene: RetrospectiveScene) =>
  scene.model === "calendar"
    ? getCalendarDays(scene).length
    : scene.photos.length || PLACEHOLDER_BLOCKS.length;

const getCalendarCover = (scene: RetrospectiveScene) => {
  const days = getCalendarDays(scene);
  const chosen = days.find(
    ({ image }) => scene.photos[image]?.id === scene.coverId,
  );
  return (chosen ?? days.at(-1))?.image ?? 0;
};

export const getCoverIndex = (scene: RetrospectiveScene) => {
  if (scene.model === "calendar") return getCalendarCover(scene);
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

const getSingleStepDuration = (
  scene: RetrospectiveScene,
  active: number,
  images: number,
) => {
  const target = getStepDuration(scene, images, SINGLE_CADENCE);
  const videos = countVideos(scene);
  if (videos === 0) return target;
  if (videos === images) return Math.min(target, MAX_VIDEO_STEP);
  const available = (active - videos * MIN_VIDEO_TIME) / (images - videos);
  return Math.min(target, Math.max(MIN_PHOTO_TIME, available));
};

const getVideoHold = (
  scene: RetrospectiveScene,
  steps: number,
  stepDuration: number,
) => {
  const videos = countVideos(scene);
  if (videos === 0) return 1;
  const available = (steps - getImageCount(scene) + videos) / videos;
  return Math.max(
    1,
    Math.min(Math.ceil(MIN_VIDEO_TIME / stepDuration), Math.floor(available)),
  );
};

const getStepCount = (scene: RetrospectiveScene): number => {
  const active = getActiveDuration(scene);
  if (scene.model === "calendar") {
    const minSteps = getMinCalendarSteps(scene);
    const cadence =
      scene.calendarRhythm === "cascata"
        ? CALENDAR_CASCADE_CADENCE
        : PULSE_CADENCE;
    const target = getStepDuration(scene, minSteps, cadence);
    return Math.max(minSteps, Math.round(active / target));
  }
  const images = getImageCount(scene);
  if (scene.model === "single") {
    const target = getSingleStepDuration(scene, active, images);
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

const createBouncingItems = (
  scene: RetrospectiveScene,
  steps: number,
  getHold: (image: number) => number,
) => {
  const images = getImageCount(scene);
  const cover = getCoverIndex(scene);
  const last = images - 1;
  const isNearEnd = cover >= last - cover;
  const passage = images + Math.min(cover, last - cover);
  const end = isNearEnd ? last * 2 - cover : cover;
  const getBounced = (stepsBack: number) => bounce(end - stepsBack, images);
  const passageSteps = Array.from({ length: passage }, (_, stepsBack) =>
    getHold(getBounced(stepsBack)),
  ).reduce((total, hold) => total + hold, 0);
  if (steps >= passageSteps) return getBounced;

  const others = Array.from({ length: images }, (_, index) => index).filter(
    (index) => index !== cover,
  );
  return (stepsBack: number) =>
    stepsBack === 0
      ? cover
      : others[bounce(others.length - stepsBack, others.length)];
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
  if (scene.model === "calendar") {
    const { steps } = getTimeline(scene);
    return getCalendarSequence(scene, steps, getCoverIndex(scene));
  }
  const images = getImageCount(scene);
  if (scene.model === "grid") {
    const order = createOrder(scene);
    if (scene.order !== "vaievolta") return order;
    const others = order.slice(0, -1);
    return [...others, ...others.slice(1, -1).reverse(), ...order.slice(-1)];
  }

  const { steps, stepDuration } = getTimeline(scene);
  const videoHold = getVideoHold(scene, steps, stepDuration);
  const getHold = (image: number) => (isVideo(scene, image) ? videoHold : 1);
  if (scene.order === "vaievolta") {
    const getItem = createBouncingItems(scene, steps, getHold);
    return createHeldSequence({ steps, getItem, getHold }, images);
  }
  const order = createOrder(scene);
  const getItem = (stepsBack: number) => order[modulo(-1 - stepsBack, images)];
  return createHeldSequence({ steps, getItem, getHold }, images);
};

export const getStep = (scene: RetrospectiveScene, timeMs: number) => {
  const { steps, stepDuration } = getTimeline(scene);
  const time = timeMs % obterDuracaoCicloMs(scene);
  return Math.min(steps - 1, Math.floor(time / stepDuration));
};

export const getCut = (
  scene: RetrospectiveScene,
  sequence: number[],
  step: number,
) =>
  scene.model === "single" &&
  scene.photos.length > 1 &&
  isVideo(scene, sequence[step])
    ? getRunStart(sequence, step)
    : step;

export const getFrameKey = (scene: RetrospectiveScene, timeMs: number) => {
  const step = getStep(scene, timeMs);
  if (countVideos(scene) === 0) return `${step}`;

  const time = timeMs % obterDuracaoCicloMs(scene);
  if (scene.model !== "single") return `${step}-${getVideoTick(time)}`;
  const sequence = getSequence(scene);
  if (!isVideo(scene, sequence[step])) return `${step}`;
  const start = getRunStart(sequence, step) * getTimeline(scene).stepDuration;
  return `${step}-${getVideoTick(time - start)}`;
};

export const getFinalTime = (scene: RetrospectiveScene) => {
  const { steps, stepDuration } = getTimeline(scene);
  return (steps - 0.5) * stepDuration;
};
