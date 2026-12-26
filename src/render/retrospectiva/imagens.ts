import {
  PLACEHOLDER_BLOCKS,
  type RetrospectiveScene,
} from "../../constants/retrospectiva";
import { clipArea } from "../forma";
import type { Area } from "../geometria";

export type ImagePainter = (index: number, area: Area) => void;

const drawBlock = (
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
) => {
  if (!source.width || !source.height) return;

  const scale = Math.max(
    area.width / source.width,
    area.height / source.height,
  );
  const width = area.width / scale;
  const height = area.height / scale;
  context.drawImage(
    source,
    (source.width - width) / 2,
    (source.height - height) / 2,
    width,
    height,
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
  ): ImagePainter =>
  (index, area) => {
    clipArea(context, area, () => {
      if (photos.length > 0) drawPhoto(context, photos[index].source, area);
      else drawBlock(context, index, area);
    });
  };
