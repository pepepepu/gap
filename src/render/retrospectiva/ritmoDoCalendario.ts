import { DEMO_DAYS } from "../../constants/calendario";
import type { RetrospectiveScene } from "../../constants/retrospectiva";

const FINAL_SHARE = 0.2;
const MIN_FINAL_TIME = 1000;
const MIN_PULSE_STEPS = 8;

export interface CalendarDay {
  day: number;
  image: number;
}

export const getCalendarDays = ({
  photos,
}: Pick<RetrospectiveScene, "photos">): CalendarDay[] =>
  photos.length === 0
    ? DEMO_DAYS.map((day, image) => ({ day, image }))
    : photos
        .flatMap(({ day }, image) => (day === null ? [] : [{ day, image }]))
        .sort((first, second) => first.day - second.day);

export const getMinCalendarSteps = (scene: RetrospectiveScene) =>
  scene.calendarRhythm === "pulsando"
    ? MIN_PULSE_STEPS
    : Math.ceil((getCalendarDays(scene).length + 1) / (1 - FINAL_SHARE));

const getFinalSteps = (steps: number, stepDuration: number) =>
  Math.min(
    Math.floor(steps / 2),
    Math.max(1, Math.ceil(MIN_FINAL_TIME / stepDuration)),
  );

const isOnBeat = (position: number, step: number, days: number) =>
  (position + step) % 2 === 0 || (days > 1 && step % days === position);

export const getRevealStep = (
  { calendarRhythm }: RetrospectiveScene,
  position: number,
) => (calendarRhythm === "cascata" ? position + 1 : 0);

export const isDayVisible = (
  scene: RetrospectiveScene,
  position: number,
  {
    step,
    steps,
    stepDuration,
  }: Record<"step" | "steps" | "stepDuration", number>,
) => {
  if (scene.calendarRhythm === "cascata") {
    return step >= getRevealStep(scene, position);
  }
  return (
    step >= steps - getFinalSteps(steps, stepDuration) ||
    isOnBeat(position, step, getCalendarDays(scene).length)
  );
};

export const getCalendarSequence = (
  scene: RetrospectiveScene,
  steps: number,
  cover: number,
) => {
  const days = getCalendarDays(scene);
  if (days.length === 0) return [0];
  const delay = scene.calendarRhythm === "cascata" ? 1 : 0;
  return Array.from({ length: steps }, (_, step) => {
    if (step === steps - 1) return cover;
    return days[Math.max(0, step - delay) % days.length].image;
  });
};
