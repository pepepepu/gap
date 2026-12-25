import type { Composition, FontId } from "../constants/composicao";
import { FONTS } from "../constants/fontes";
import { theme } from "../styles/theme";
import { drawHole, drawPiece, type PhotoPainter } from "./acabamento";
import { clipArea } from "./forma";
import { getCutoutCenter, type Area, type Geometry } from "./geometria";
import { drawGrain } from "./grao";
import { createPhotoPainter, type PhotoLayer } from "./impressao";
import { layoutText, type TextMeasurer } from "./texto";

export type ImageSource = HTMLImageElement | HTMLCanvasElement;

const EMPTY_IMAGE_TEXT = "A imagem aparecerá aqui";
const MEASURE_FONT_SIZE = 100;

export const PLACEHOLDER_FONT = `500 16px ${theme.fonts.body}`;

export const getArtFont = (fontId: FontId, size: number) =>
  `${FONTS[fontId].weight} ${size}px ${FONTS[fontId].family}`;

const createMeasurer = (
  context: CanvasRenderingContext2D,
  fontId: FontId,
): TextMeasurer => {
  const widths = new Map<string, number>();

  return (text) => {
    const cached = widths.get(text);
    if (cached !== undefined) return cached;

    context.font = getArtFont(fontId, MEASURE_FONT_SIZE);
    const width = context.measureText(text).width / MEASURE_FONT_SIZE;
    widths.set(text, width);
    return width;
  };
};

const drawTextSection = (
  context: CanvasRenderingContext2D,
  composition: Composition,
  geometry: Geometry,
  paintPhoto: PhotoPainter | null,
): number => {
  const { bgColor, textColor, font, size, cutoutPositions } = composition;
  const { text: area, image: imageArea } = geometry;

  context.fillStyle = bgColor;
  context.fillRect(area.x, area.y, area.width, area.height);

  const { fontSize, cutoutSize, texts, cutouts } = layoutText(
    composition,
    paintPhoto !== null,
    area,
    createMeasurer(context, font),
  );

  context.font = getArtFont(font, fontSize);
  context.textAlign = "left";
  context.textBaseline = "alphabetic";
  context.fillStyle = textColor;

  const metrics = context.measureText("x");
  const baselineOffset =
    (metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2;
  texts.forEach(({ text, x, centerY }) =>
    context.fillText(text, x, centerY + baselineOffset),
  );

  if (!paintPhoto) return fontSize;

  const scale = cutoutSize / size;
  const width = imageArea.width * scale;
  const height = imageArea.height * scale;

  cutouts.forEach(({ index, x, y }) => {
    const position = cutoutPositions[index];
    const photoArea = {
      x: x + cutoutSize / 2 - (position.x / 100) * width,
      y: y + cutoutSize / 2 - (position.y / 100) * height,
      width,
      height,
    };
    drawPiece(
      context,
      composition,
      { x, y, size: cutoutSize },
      photoArea,
      paintPhoto,
    );
  });

  return fontSize;
};

const drawImageSection = (
  context: CanvasRenderingContext2D,
  composition: Composition,
  area: Area,
  paintPhoto: PhotoPainter | null,
) => {
  context.fillStyle = paintPhoto ? composition.bgColor : theme.colors.border;
  context.fillRect(area.x, area.y, area.width, area.height);

  if (!paintPhoto) {
    context.font = PLACEHOLDER_FONT;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = theme.colors.ink;
    context.fillText(
      EMPTY_IMAGE_TEXT,
      area.x + area.width / 2,
      area.y + area.height / 2,
      area.width,
    );
    return;
  }

  paintPhoto(context, area);

  const { cutoutPositions, quantity, size } = composition;
  cutoutPositions.slice(0, quantity).forEach((position) => {
    const center = getCutoutCenter(position, area);
    drawHole(context, composition, {
      x: center.x - size / 2,
      y: center.y - size / 2,
      size,
    });
  });
};

export const drawComposition = (
  context: CanvasRenderingContext2D,
  composition: Composition,
  geometry: Geometry,
  source: ImageSource | null,
  layer: PhotoLayer,
): number => {
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = layer.isReduced ? "medium" : "high";

  context.fillStyle = composition.bgColor;
  context.fillRect(0, 0, geometry.width, geometry.height);

  const paintPhoto =
    source &&
    createPhotoPainter(context, composition, geometry.image, source, layer);
  let fontSize = composition.textSize;

  clipArea(context, geometry.text, () => {
    fontSize = drawTextSection(context, composition, geometry, paintPhoto);
  });
  clipArea(context, geometry.image, () =>
    drawImageSection(context, composition, geometry.image, paintPhoto),
  );
  drawGrain(context, composition.grain, geometry.width, geometry.height);

  return fontSize;
};
