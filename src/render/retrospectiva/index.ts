import {
  getCaption,
  VIDEO_SIZE,
  type Model,
  type RetrospectivePhoto,
  type RetrospectiveScene,
} from "../../constants/retrospectiva";
import type { Area } from "../geometria";
import { theme } from "../../styles/theme";
import { drawCalendar, drawFocusedDay } from "./calendario";
import { getPaperColor, getSymbolColor } from "./cores";
import { drawBackground, getSurface } from "./fundo";
import { drawPageGrain } from "./graoDaPagina";
import { createImagePainter, type ImagePainter } from "./imagens";
import { CAPTION_BASELINE, getContentArea, type ModelRenderer } from "./modelo";
import { drawFocusedCell, drawGrid } from "./multiplosVaos";
import {
  getCut,
  getSequence,
  getStep,
  getTimeline,
  obterDuracaoCicloMs,
} from "./tempo";
import { drawSingleGap } from "./vaoUnico";

export { obterDuracaoCicloMs } from "./tempo";

const RENDERERS: Record<Model, ModelRenderer> = {
  single: drawSingleGap,
  grid: drawGrid,
  calendar: drawCalendar,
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

interface Moment {
  sequence: number[];
  step: number;
  steps: number;
  stepDuration: number;
  cut: number;
}

const drawPage = (
  context: CanvasRenderingContext2D,
  scene: RetrospectiveScene,
  moment: Moment,
  drawModel: ModelRenderer,
  paintImage: ImagePainter,
) => {
  const page = getPaperColor(scene, moment.sequence, {
    ...moment,
    step: moment.cut,
  });
  const { paper, textColor, symbolText, plate } = getSurface(scene, page);

  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  drawBackground(context, scene, page);

  context.textAlign = "left";
  context.textBaseline = "alphabetic";
  drawModel(context, {
    ...moment,
    scene,
    paper,
    textColor,
    plate,
    paintImage,
    getColor: (image, position) =>
      scene.model === "calendar" && plate
        ? getSymbolColor(scene, plate, textColor, image, position)
        : getSymbolColor(scene, paper, symbolText, image, position),
  });

  if (scene.hasCaption) drawCaption(context, scene, textColor, plate);
  drawPageGrain(context, scene.grain, moment.step);
  context.restore();
};

export const drawRetrospective = (
  context: CanvasRenderingContext2D,
  scene: RetrospectiveScene,
  timeMs: number,
) => {
  const step = getStep(scene, timeMs);
  const sequence = getSequence(scene);
  const moment = {
    ...getTimeline(scene),
    sequence,
    step,
    cut: getCut(scene, sequence, step),
  };
  const time = timeMs % obterDuracaoCicloMs(scene);
  const paintImage = createImagePainter(context, scene, time);
  drawPage(context, scene, moment, RENDERERS[scene.model], paintImage);
};

const FOCUS_RENDERERS: Record<Model, ModelRenderer> = {
  single: drawSingleGap,
  grid: drawFocusedCell,
  calendar: drawFocusedDay,
};

const FOCUS_MOMENT: Moment = {
  sequence: [0],
  step: 0,
  steps: 1,
  stepDuration: 1,
  cut: 0,
};

export const drawFocusedPhoto = (
  context: CanvasRenderingContext2D,
  scene: RetrospectiveScene,
  photo: RetrospectivePhoto,
  timeMs: number,
): Area | null => {
  const focused = { ...scene, photos: [photo] };
  const paintImage = createImagePainter(context, focused, timeMs);
  let gap: Area | null = null;
  drawPage(
    context,
    focused,
    FOCUS_MOMENT,
    FOCUS_RENDERERS[scene.model],
    (index, area) => {
      gap = area;
      paintImage(index, area);
    },
  );
  return gap;
};
