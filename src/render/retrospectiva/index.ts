import {
  RETROSPECTIVE_YEAR,
  VIDEO_SIZE,
  type Model,
  type RetrospectiveScene,
} from "../../constants/retrospectiva";
import { theme } from "../../styles/theme";
import { getPaperColor, getSymbolColor, getTextColor } from "./cores";
import { createImagePainter } from "./imagens";
import type { ModelRenderer } from "./modelo";
import { drawGrid } from "./multiplosVaos";
import { getSequence, getStep, getTimeline } from "./tempo";
import { drawSingleGap } from "./vaoUnico";

export { obterDuracaoCicloMs } from "./tempo";

const RENDERERS: Record<Model, ModelRenderer> = {
  single: drawSingleGap,
  grid: drawGrid,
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
  timeMs: number,
) => {
  const { width, height } = VIDEO_SIZE;
  const step = getStep(scene, timeMs);
  const sequence = getSequence(scene);
  const paper = getPaperColor(scene, sequence, { ...getTimeline(scene), step });
  const textColor = getTextColor(paper);

  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.fillStyle = paper;
  context.fillRect(0, 0, width, height);

  context.textAlign = "left";
  context.textBaseline = "alphabetic";
  RENDERERS[scene.model](context, {
    scene,
    sequence,
    step,
    textColor,
    paintImage: createImagePainter(context, scene),
    getColor: (image, position) =>
      getSymbolColor(scene, paper, textColor, image, position),
  });

  if (scene.hasCaption) {
    context.fillStyle = textColor;
    drawCaption(context, scene);
  }
  context.restore();
};
