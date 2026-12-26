import type { RetrospectiveScene } from "../../constants/retrospectiva";
import type { ImagePainter } from "./imagens";

export interface ModelFrame {
  scene: RetrospectiveScene;
  sequence: number[];
  step: number;
  textColor: string;
  paintImage: ImagePainter;
  getColor: (image: number | null, position: number) => string;
}

export type ModelRenderer = (
  context: CanvasRenderingContext2D,
  frame: ModelFrame,
) => void;

export const PAGE_MARGIN = 64;
export const REFERENCE_SIZE = 100;

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
