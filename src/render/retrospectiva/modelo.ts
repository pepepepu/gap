import {
  STORY_MARGINS,
  VIDEO_SIZE,
  type RetrospectiveScene,
} from "../../constants/retrospectiva";
import type { Area } from "../geometria";
import type { ImagePainter } from "./imagens";

export interface ModelFrame {
  scene: RetrospectiveScene;
  sequence: number[];
  cut: number;
  step: number;
  steps: number;
  stepDuration: number;
  paper: string;
  textColor: string;
  plate: string | null;
  paintImage: ImagePainter;
  getColor: (image: number | null, position: number) => string;
}

export type ModelRenderer = (
  context: CanvasRenderingContext2D,
  frame: ModelFrame,
) => void;

const SIDE_MARGIN = STORY_MARGINS.side + 4;
const CAPTION_SPACE = 64;

export const CAPTION_BASELINE = VIDEO_SIZE.height - STORY_MARGINS.bottom - 16;
export const REFERENCE_SIZE = 100;

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export const getContentArea = ({ hasCaption }: RetrospectiveScene): Area => ({
  x: SIDE_MARGIN,
  y: STORY_MARGINS.top,
  width: VIDEO_SIZE.width - SIDE_MARGIN * 2,
  height:
    VIDEO_SIZE.height -
    STORY_MARGINS.top -
    STORY_MARGINS.bottom -
    (hasCaption ? CAPTION_SPACE : 0),
});
