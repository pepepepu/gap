import {
  DEFAULT_CAPTION_YEAR,
  getPrefix,
  INDEX_SIZES,
  type IndexItem,
  type IndexScene,
} from "../../constants/indice";
import {
  DEFAULT_CAPTION_NAME,
  PLACEHOLDER_BLOCKS,
} from "../../constants/retrospectiva";
import { theme } from "../../styles/theme";
import { getArtFont } from "../desenho";
import { clipArea } from "../forma";
import type { Area } from "../geometria";
import { ensureVisible, getTextColor } from "../retrospectiva/cores";
import { drawDelimiter } from "../retrospectiva/delimitadores";
import { drawPageGrain } from "../retrospectiva/graoDaPagina";
import { drawBlock, drawPhoto } from "../retrospectiva/imagens";
import { REFERENCE_SIZE } from "../retrospectiva/modelo";
import {
  fitText,
  getIndexLayout,
  getPageFrame,
  getTitle,
  TITLE_SIZE,
  type IndexMeasurer,
} from "./layout";

const CAPTION_SIZE = 30;
const CAP_HEIGHT = 0.72;
const MAX_THICKNESS_SHARE = 0.5;
const FOCUS_SIZE = 560;
const FOCUS_TEXT_SIZE = 96;
const FOCUS_SPACE = 110;

export const getIndexCaption = ({
  captionName,
  captionYear,
}: Pick<IndexScene, "captionName" | "captionYear">) =>
  `${captionName.trim() || DEFAULT_CAPTION_NAME}[] · ${captionYear.trim() || DEFAULT_CAPTION_YEAR}`;

export const getItemColor = (
  { symbolMode, symbolColor, paperColor }: IndexScene,
  { color, photo, block }: IndexItem,
) => {
  if (color !== null) return color;
  const text = getTextColor(paperColor);
  if (symbolMode === "fixo") return symbolColor ?? text;
  return ensureVisible(
    photo?.color ?? PLACEHOLDER_BLOCKS[block][0],
    paperColor,
    text,
  );
};

const createMeasurer = (
  context: CanvasRenderingContext2D,
  { font }: IndexScene,
): IndexMeasurer => {
  context.font = getArtFont(font, REFERENCE_SIZE);
  const { actualBoundingBoxAscent } = context.measureText("0");
  return {
    getWidth: (text) => {
      if (!text) return 0;
      const { width, actualBoundingBoxRight } = context.measureText(text);
      return Math.max(width, actualBoundingBoxRight) / REFERENCE_SIZE;
    },
    capHeight: actualBoundingBoxAscent / REFERENCE_SIZE,
  };
};

const drawCenteredText = (
  context: CanvasRenderingContext2D,
  text: string,
  { x, width }: Area,
  size: number,
  baseline: number,
) => {
  const getFont = (value: number) => `400 ${value}px ${theme.fonts.body}`;
  context.textAlign = "center";
  context.font = getFont(size);
  const natural = context.measureText(text).width;
  if (natural > width) context.font = getFont((size * width) / natural);
  context.fillText(text, x + width / 2, baseline);
  context.textAlign = "left";
};

const drawGap = (
  context: CanvasRenderingContext2D,
  scene: IndexScene,
  item: IndexItem,
  gap: Area,
  symbols: { left: Area; right: Area },
  thickness: number,
) => {
  clipArea(context, gap, () => {
    if (item.photo) {
      drawPhoto(context, item.photo.source, gap, item.framing);
    } else {
      drawBlock(context, item.block, gap);
    }
  });
  const color = getItemColor(scene, item);
  (["left", "right"] as const).forEach((side) =>
    drawDelimiter(
      context,
      scene.symbol,
      side,
      symbols[side],
      color,
      thickness,
      MAX_THICKNESS_SHARE,
    ),
  );
};

const drawPage = (
  context: CanvasRenderingContext2D,
  scene: IndexScene,
  drawContent: () => void,
) => {
  const { width, height } = INDEX_SIZES[scene.format];
  const { list, top, captionBaseline } = getPageFrame(scene);
  const textColor = getTextColor(scene.paperColor);
  const title = getTitle(scene);

  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.fillStyle = scene.paperColor;
  context.fillRect(0, 0, width, height);
  context.textAlign = "left";
  context.textBaseline = "alphabetic";

  context.fillStyle = textColor;
  if (title) {
    const baseline = top + TITLE_SIZE * CAP_HEIGHT;
    drawCenteredText(context, title, list, TITLE_SIZE, baseline);
  }
  drawContent();
  if (scene.hasCaption) {
    context.fillStyle = textColor;
    const caption = getIndexCaption(scene);
    drawCenteredText(context, caption, list, CAPTION_SIZE, captionBaseline);
  }
  drawPageGrain(context, scene.grain, 0);
  context.restore();
};

export const drawIndex = (
  context: CanvasRenderingContext2D,
  scene: IndexScene,
) =>
  drawPage(context, scene, () => {
    const layout = getIndexLayout(scene, createMeasurer(context, scene));
    const textColor = getTextColor(scene.paperColor);

    layout.rows.forEach((row, index) => {
      const { gap, symbols, prefix, baseline, lines } = row;
      drawGap(
        context,
        scene,
        scene.items[index],
        gap,
        symbols,
        layout.thickness,
      );
      context.fillStyle = textColor;
      context.font = getArtFont(scene.font, layout.fontSize);
      if (prefix) context.fillText(prefix, layout.prefixX, baseline);
      lines.forEach((line) => {
        context.font = getArtFont(scene.font, line.size);
        context.fillText(line.text, layout.textX, line.baseline);
      });
    });
  });

export const drawFocusedItem = (
  context: CanvasRenderingContext2D,
  scene: IndexScene,
  index: number,
): Area => {
  const { list } = getPageFrame(scene);
  const item = scene.items[index];
  const text = item.text.trim();
  const label = [getPrefix(scene.prefix, index), text]
    .filter(Boolean)
    .join(" ");
  const labelSpace = label ? FOCUS_SPACE + FOCUS_TEXT_SIZE : 0;
  const top = list.y + (list.height - FOCUS_SIZE - labelSpace) / 2;
  const gap = {
    x: list.x + (list.width - FOCUS_SIZE) / 2,
    y: top,
    width: FOCUS_SIZE,
    height: FOCUS_SIZE,
  };

  drawPage(context, scene, () => {
    const measurer = createMeasurer(context, scene);
    const { rows, thickness } = getIndexLayout(scene, measurer);
    const [row] = rows;
    const scale = FOCUS_SIZE / row.gap.width;
    const toFocus = (area: Area): Area => ({
      x: gap.x + (area.x - row.gap.x) * scale,
      y: gap.y,
      width: area.width * scale,
      height: FOCUS_SIZE,
    });
    drawGap(
      context,
      scene,
      item,
      gap,
      { left: toFocus(row.symbols.left), right: toFocus(row.symbols.right) },
      thickness * scale,
    );
    if (!label) return;
    const { size } = fitText(label, FOCUS_TEXT_SIZE, list.width, 0, measurer);
    context.font = getArtFont(scene.font, size);
    context.fillStyle = getTextColor(scene.paperColor);
    context.textAlign = "center";
    context.fillText(
      label,
      list.x + list.width / 2,
      top + FOCUS_SIZE + labelSpace,
    );
    context.textAlign = "left";
  });
  return gap;
};
