import {
  BRAND_COLORS,
  PLACEHOLDER_BLOCKS,
  type RetrospectiveScene,
} from "../../constants/retrospectiva";
import { theme } from "../../styles/theme";
import { shuffle } from "../../utils/aleatorio";
import { getContrast, getReadableColor, mixColors } from "../../utils/cor";

const TEXT_CONTRAST = 4.5;
const SYMBOL_CONTRAST = 3;
const BRAND_SYMBOL_CONTRAST = 2;
const MIN_PAPER_DURATION = 170;
const PAPER_COLORS = [theme.colors.background, ...BRAND_COLORS];
const SYMBOL_SEED = 7919;

interface FrameTime {
  step: number;
  steps: number;
  stepDuration: number;
}

const getImageColor = (
  { photos }: RetrospectiveScene,
  index: number,
  blockSide: 0 | 1,
) =>
  photos.length > 0
    ? photos[index].color
    : PLACEHOLDER_BLOCKS[index][blockSide];

const getPaperStep = ({ step, steps, stepDuration }: FrameTime) => {
  const group = Math.ceil(MIN_PAPER_DURATION / stepDuration);
  const lastStep = steps - 1;
  return Math.max(0, lastStep - Math.floor((lastStep - step) / group) * group);
};

export const getPaperColor = (
  scene: RetrospectiveScene,
  sequence: number[],
  time: FrameTime,
) => {
  if (scene.paperMode === "fixo" || scene.paperMode === "imagem") {
    return scene.paperColor;
  }

  const step = getPaperStep(time);
  if (scene.paperMode === "foto") {
    const isLast = step === time.steps - 1;
    const index = isLast
      ? sequence[sequence.length - 1]
      : sequence[step % sequence.length];
    return getImageColor(scene, index, 1);
  }
  const colors = shuffle(PAPER_COLORS, scene.seed);
  return colors[step % colors.length];
};

export const getTextColor = (paper: string) => {
  const color = getReadableColor(paper);
  if (getContrast(paper, color) >= TEXT_CONTRAST) return color;
  return getContrast(paper, "#000000") >= getContrast(paper, "#FFFFFF")
    ? "#000000"
    : "#FFFFFF";
};

export const ensureVisible = (color: string, paper: string, text: string) => {
  for (let amount = 0; amount < 1; amount += 0.1) {
    const mixed = mixColors(color, text, amount);
    if (getContrast(mixed, paper) >= SYMBOL_CONTRAST) return mixed;
  }
  return text;
};

const getRandomSymbolColor = (
  scene: RetrospectiveScene,
  paper: string,
  text: string,
  position: number,
) => {
  const colors = shuffle(BRAND_COLORS, scene.seed + SYMBOL_SEED).filter(
    (color) => getContrast(color, paper) >= BRAND_SYMBOL_CONTRAST,
  );
  return colors.length > 0 ? colors[position % colors.length] : text;
};

export const getSymbolColor = (
  scene: RetrospectiveScene,
  paper: string,
  text: string,
  image: number | null,
  position: number,
) => {
  if (scene.symbol === "nenhum") return text;
  if (scene.symbolMode === "foto") {
    return image === null
      ? text
      : ensureVisible(getImageColor(scene, image, 0), paper, text);
  }
  if (scene.symbolMode === "aleatorio") {
    return getRandomSymbolColor(scene, paper, text, position);
  }
  if (scene.symbolColor === null) return text;
  return scene.paperMode === "fixo"
    ? scene.symbolColor
    : ensureVisible(scene.symbolColor, paper, text);
};
