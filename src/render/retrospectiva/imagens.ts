import {
  DEFAULT_FRAMING,
  PLACEHOLDER_BLOCKS,
  type Framing,
  type RetrospectiveScene,
} from "../../constants/retrospectiva";
import { clipArea } from "../forma";
import type { Area } from "../geometria";
import { getVideoFrame } from "./amostragem";
import { getVisibleArea } from "./enquadramento";

export type ImagePainter = (
  index: number,
  area: Area,
  startMs?: number,
) => void;

export const drawBlock = (
  context: CanvasRenderingContext2D,
  index: number,
  { x, y, width, height }: Area,
) => {
  const [base, accent] = PLACEHOLDER_BLOCKS[index];
  const column = index % 3;
  const row = index % 4;

  context.fillStyle = base;
  context.fillRect(x, y, width, height);
  context.fillStyle = accent;
  context.fillRect(
    x + (column * width) / 3,
    y + (row * height) / 4,
    width / 3,
    height / 4,
  );
};

export const drawPhoto = (
  context: CanvasRenderingContext2D,
  source: HTMLCanvasElement,
  area: Area,
  framing: Framing = DEFAULT_FRAMING,
) => {
  if (!source.width || !source.height) return;

  const visible = getVisibleArea(framing, source, area);
  context.drawImage(
    source,
    visible.x,
    visible.y,
    visible.width,
    visible.height,
    area.x,
    area.y,
    area.width,
    area.height,
  );
};

export const createImagePainter =
  (
    context: CanvasRenderingContext2D,
    { photos }: RetrospectiveScene,
    timeMs: number,
  ): ImagePainter =>
  (index, area, startMs = 0) => {
    clipArea(context, area, () => {
      if (photos.length === 0) {
        drawBlock(context, index, area);
        return;
      }
      const { source, frames, framing } = photos[index];
      const frame = frames?.[getVideoFrame(timeMs - startMs, frames.length)];
      drawPhoto(context, frame ?? source, area, framing);
    });
  };
