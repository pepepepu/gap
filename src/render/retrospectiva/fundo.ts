import {
  VIDEO_SIZE,
  type RetrospectiveScene,
  type Veil,
} from "../../constants/retrospectiva";
import { theme } from "../../styles/theme";
import { mixColors } from "../../utils/cor";
import { getTextColor } from "./cores";
import { drawPhoto } from "./imagens";

interface Surface {
  paper: string;
  textColor: string;
  symbolText: string;
  plate: string | null;
}

export const VEILS: Record<
  Exclude<Veil, "nenhum">,
  { color: string; opacity: number; text: string }
> = {
  claro: {
    color: theme.colors.background,
    opacity: 0.56,
    text: theme.colors.ink,
  },
  escuro: {
    color: theme.colors.ink,
    opacity: 0.63,
    text: theme.colors.surface,
  },
};

const getBackground = ({ paperMode, background }: RetrospectiveScene) =>
  paperMode === "imagem" ? background : null;

export const getSurface = (
  scene: RetrospectiveScene,
  paper: string,
): Surface => {
  const background = getBackground(scene);
  if (!background) {
    const textColor = getTextColor(paper);
    return { paper, textColor, symbolText: textColor, plate: null };
  }
  if (scene.veil === "nenhum") {
    return {
      paper: background.color,
      textColor: getTextColor(paper),
      symbolText: getTextColor(background.color),
      plate: paper,
    };
  }
  const { color, opacity, text } = VEILS[scene.veil];
  return {
    paper: mixColors(background.color, color, opacity),
    textColor: text,
    symbolText: text,
    plate: null,
  };
};

export const drawBackground = (
  context: CanvasRenderingContext2D,
  scene: RetrospectiveScene,
  paper: string,
) => {
  const page = { x: 0, y: 0, ...VIDEO_SIZE };
  context.fillStyle = paper;
  context.fillRect(page.x, page.y, page.width, page.height);

  const background = getBackground(scene);
  if (!background) return;
  drawPhoto(context, background.source, page);

  if (scene.veil === "nenhum") return;
  const { color, opacity } = VEILS[scene.veil];
  context.globalAlpha = opacity;
  context.fillStyle = color;
  context.fillRect(page.x, page.y, page.width, page.height);
  context.globalAlpha = 1;
};
