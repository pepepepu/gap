import {
  getCaption,
  VIDEO_SIZE,
  type Model,
  type RetrospectiveScene,
} from "../../constants/retrospectiva";
import { theme } from "../../styles/theme";
import { getPaperColor, getSymbolColor } from "./cores";
import { drawBackground, getSurface } from "./fundo";
import { drawPageGrain } from "./graoDaPagina";
import { createImagePainter } from "./imagens";
import { CAPTION_BASELINE, getContentArea, type ModelRenderer } from "./modelo";
import { drawGrid } from "./multiplosVaos";
import { getSequence, getStep, getTimeline } from "./tempo";
import { drawSingleGap } from "./vaoUnico";

export { obterDuracaoCicloMs } from "./tempo";

const RENDERERS: Record<Model, ModelRenderer> = {
  single: drawSingleGap,
  grid: drawGrid,
};

const CAPTION_SIZE = 30;
const CAPTION_PADDING = 14;

const drawCaption = (
  context: CanvasRenderingContext2D,
  scene: RetrospectiveScene,
  textColor: string,
  plate: string | null,
) => {
  const caption = getCaption(scene);
  const centerX = VIDEO_SIZE.width / 2;
  context.textAlign = "center";
  context.font = `400 ${CAPTION_SIZE}px ${theme.fonts.body}`;
  const available = getContentArea(scene).width - CAPTION_PADDING * 2;
  const naturalWidth = context.measureText(caption).width;
  const width = Math.min(available, naturalWidth);
  context.font = `400 ${(CAPTION_SIZE * width) / naturalWidth}px ${theme.fonts.body}`;

  if (plate) {
    const plateWidth = width + CAPTION_PADDING * 2;
    context.fillStyle = plate;
    context.fillRect(
      centerX - plateWidth / 2,
      CAPTION_BASELINE - 32,
      plateWidth,
      46,
    );
  }
  context.fillStyle = textColor;
  context.fillText(caption, centerX, CAPTION_BASELINE);
};

export const drawRetrospective = (
  context: CanvasRenderingContext2D,
  scene: RetrospectiveScene,
  timeMs: number,
) => {
  const step = getStep(scene, timeMs);
  const sequence = getSequence(scene);
  const timeline = getTimeline(scene);
  const page = getPaperColor(scene, sequence, { ...timeline, step });
  const { paper, textColor, symbolText, plate } = getSurface(scene, page);

  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  drawBackground(context, scene, page);

  context.textAlign = "left";
  context.textBaseline = "alphabetic";
  RENDERERS[scene.model](context, {
    scene,
    sequence,
    step,
    steps: timeline.steps,
    textColor,
    plate,
    paintImage: createImagePainter(context, scene),
    getColor: (image, position) =>
      getSymbolColor(scene, paper, symbolText, image, position),
  });

  if (scene.hasCaption) drawCaption(context, scene, textColor, plate);
  drawPageGrain(context, scene.grain, step);
  context.restore();
};
