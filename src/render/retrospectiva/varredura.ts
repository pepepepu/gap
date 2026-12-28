import { VIDEO_SIZE } from "../../constants/retrospectiva";
import { drawPhoto } from "./imagens";

export const drawScrubFrame = (
  context: CanvasRenderingContext2D,
  frame: HTMLCanvasElement,
) => {
  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  drawPhoto(context, frame, { x: 0, y: 0, ...VIDEO_SIZE });
  context.restore();
};
