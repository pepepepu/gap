import type { ImageSource } from "./desenho";

type FrameListener = () => void;

const versions = new WeakMap<ImageSource, number>();
const listeners = new WeakMap<ImageSource, Set<FrameListener>>();

export const getFrameVersion = (source: ImageSource) =>
  versions.get(source) ?? 0;

export const publishFrame = (source: ImageSource) => {
  versions.set(source, getFrameVersion(source) + 1);
  listeners.get(source)?.forEach((listener) => listener());
};

export const subscribeToFrames = (
  source: ImageSource,
  listener: FrameListener,
) => {
  const current = listeners.get(source) ?? new Set<FrameListener>();
  current.add(listener);
  listeners.set(source, current);
  return () => {
    current.delete(listener);
  };
};
