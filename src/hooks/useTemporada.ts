import { useSyncExternalStore } from "react";
import { getSeason, getTimeUntilDump } from "../constants/temporada";

const MAX_TIMEOUT = 2147483647;

const subscribe = (onChange: () => void) => {
  const delay = getTimeUntilDump();
  const timer =
    delay > 0 && delay <= MAX_TIMEOUT
      ? window.setTimeout(onChange, delay)
      : undefined;
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", onChange);
  };
};

export const useTemporada = () =>
  useSyncExternalStore(subscribe, () => getSeason());
