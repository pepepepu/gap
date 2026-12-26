import type { Model } from "../../constants/retrospectiva";
import {
  RETROSPECTIVE_YEAR,
  VIDEO_SIZE,
  type RetrospectiveScene,
} from "../../constants/retrospectiva";
import { theme } from "../../styles/theme";
import { createImagePainter, type ImagePainter } from "./imagens";
import { getFrameIndex } from "./tempo";
import { drawSingleGap } from "./vaoUnico";

type ModelRenderer = (
  context: CanvasRenderingContext2D,
  scene: RetrospectiveScene,
  paintImage: ImagePainter,
) => void;

const RENDERERS: Partial<Record<Model, ModelRenderer>> = {
  single: drawSingleGap,
};

const CAPTION_BOTTOM = 112;

const getCaption = ({ photos }: RetrospectiveScene) => {
  if (photos.length === 0) return `gap[] · ${RETROSPECTIVE_YEAR}`;
  const unit = photos.length === 1 ? "FRAME" : "FRAMES";
  return `${photos.length} ${unit} · ${RETROSPECTIVE_YEAR}`;
};

const drawCaption = (
  context: CanvasRenderingContext2D,
  scene: RetrospectiveScene,
) => {
  context.font = `400 30px ${theme.fonts.body}`;
  context.textAlign = "center";
  context.fillText(
    getCaption(scene),
    VIDEO_SIZE.width / 2,
    VIDEO_SIZE.height - CAPTION_BOTTOM,
  );
};

export const drawRetrospective = (
  context: CanvasRenderingContext2D,
  scene: RetrospectiveScene,
  timestamp: number,
) => {
  const { width, height } = VIDEO_SIZE;
  const index = getFrameIndex(scene, timestamp);
  const drawModel = RENDERERS[scene.model] ?? drawSingleGap;

  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.fillStyle = scene.paperColor;
  context.fillRect(0, 0, width, height);

  context.fillStyle = scene.textColor;
  context.textAlign = "left";
  context.textBaseline = "alphabetic";
  drawModel(context, scene, createImagePainter(context, scene, index));

  if (scene.hasCaption) {
    context.fillStyle = scene.textColor;
    drawCaption(context, scene);
  }
  context.restore();
};
