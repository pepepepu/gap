import {
  PULSE_FLASH_RANGE,
  PULSE_INTERVAL_RANGE,
  PULSE_STEP,
  type PulseState,
  type TraceSettings,
} from "../../constants/rastro";

export type PulseSettings = Pick<
  TraceSettings,
  "pulseInterval" | "pulseFlash" | "pulseStart"
>;

const snap = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Math.round(value / PULSE_STEP) * PULSE_STEP));

export const getMaxFlash = (interval: number) =>
  Math.min(PULSE_FLASH_RANGE.max, interval - PULSE_STEP);

export const fitPulse = ({
  pulseInterval,
  pulseFlash,
}: Pick<PulseSettings, "pulseInterval" | "pulseFlash">) => {
  const { min, max } = PULSE_INTERVAL_RANGE;
  const interval = snap(pulseInterval, min, max);
  return {
    pulseInterval: interval,
    pulseFlash: snap(pulseFlash, PULSE_FLASH_RANGE.min, getMaxFlash(interval)),
  };
};

export const getPulseState = (
  timeMs: number,
  { pulseStart, ...durations }: PulseSettings,
): PulseState => {
  const { pulseInterval, pulseFlash } = fitPulse(durations);
  const position = Math.max(0, Math.round(timeMs)) % pulseInterval;
  if (position < pulseInterval - pulseFlash) return pulseStart;
  return pulseStart === "vazado" ? "video" : "vazado";
};
