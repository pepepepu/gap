export interface Region {
  x: number;
  y: number;
  width: number;
  height: number;
  scale: number;
}

export interface OpenFrame {
  time: number;
  read: (regions: Region[]) => Uint8Array[];
}

export type ReadingMode = "exata" | "sequencial" | "avulsa";

export interface FrameStream {
  width: number;
  height: number;
  count: number;
  step: number;
  open: (timeMs: number, reading: ReadingMode) => Promise<OpenFrame>;
}

const MAX_PATCH = 256;

export const getPatchSize = ({ width, height, scale }: Region) => ({
  columns: Math.max(1, Math.round(width * scale)),
  rows: Math.max(1, Math.round(height * scale)),
});

export const createRegion = (
  center: { x: number; y: number },
  size: { width: number; height: number },
  scale: number,
  frame: { width: number; height: number },
): Region => {
  const limit = (value: number, max: number) =>
    Math.round(Math.min(max, Math.max(0, value)));
  const left = limit(center.x - size.width / 2, frame.width - 1);
  const top = limit(center.y - size.height / 2, frame.height - 1);
  const right = limit(center.x + size.width / 2, frame.width);
  const bottom = limit(center.y + size.height / 2, frame.height);
  const width = Math.max(1, right - left);
  const height = Math.max(1, bottom - top);
  return {
    x: left,
    y: top,
    width,
    height,
    scale: Math.min(scale, MAX_PATCH / Math.max(width, height)),
  };
};
