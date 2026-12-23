import {
  SHAPE_POINTS,
  type Composition,
  type Shape,
} from "../constants/composicao";
import { theme } from "../styles/theme";
import { getCoverArea, type Area, type Geometry } from "./geometria";
import { layoutText } from "./texto";

export type ImageSource = HTMLImageElement | HTMLCanvasElement;

export const TEXT_FONT_WEIGHT = 300;
export const PLACEHOLDER_FONT_WEIGHT = 500;

const EMPTY_IMAGE_TEXT = "A imagem aparecerá aqui";
const EMPTY_IMAGE_TEXT_SIZE = 16;

export const getFont = (weight: number, size: number) =>
  `${weight} ${size}px ${theme.fonts.body}`;

const traceShape = (
  context: CanvasRenderingContext2D,
  shape: Shape,
  x: number,
  y: number,
  size: number,
) => {
  context.beginPath();
  if (shape === "circulo") {
    context.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
    return;
  }
  SHAPE_POINTS[shape].forEach(([pointX, pointY]) => {
    context.lineTo(x + (pointX / 100) * size, y + (pointY / 100) * size);
  });
  context.closePath();
};

const clipArea = (
  context: CanvasRenderingContext2D,
  area: Area,
  draw: () => void,
) => {
  context.save();
  context.beginPath();
  context.rect(area.x, area.y, area.width, area.height);
  context.clip();
  draw();
  context.restore();
};

const drawTextSection = (
  context: CanvasRenderingContext2D,
  composition: Composition,
  geometry: Geometry,
  source: ImageSource | null,
) => {
  const { bgColor, textColor, textSize, size, shape, cutoutPositions } =
    composition;
  const { text: area, image: imageArea } = geometry;

  context.fillStyle = bgColor;
  context.fillRect(area.x, area.y, area.width, area.height);

  context.font = getFont(TEXT_FONT_WEIGHT, textSize);
  context.textAlign = "left";
  context.textBaseline = "alphabetic";
  context.fillStyle = textColor;

  const layout = layoutText(context, composition, source !== null, area);
  layout.texts.forEach(({ text, x, y }) => context.fillText(text, x, y));

  if (!source) return;

  layout.cutouts.forEach(({ index, x, y }) => {
    const position = cutoutPositions[index];
    const cover = getCoverArea(source, {
      x: x + size / 2 - (position.x / 100) * imageArea.width,
      y: y + size / 2 - (position.y / 100) * imageArea.height,
      width: imageArea.width,
      height: imageArea.height,
    });

    context.save();
    traceShape(context, shape, x, y, size);
    context.clip();
    context.drawImage(source, cover.x, cover.y, cover.width, cover.height);
    context.restore();
  });
};

const drawImageSection = (
  context: CanvasRenderingContext2D,
  composition: Composition,
  area: Area,
  source: ImageSource | null,
) => {
  context.fillStyle = source ? composition.bgColor : theme.colors.border;
  context.fillRect(area.x, area.y, area.width, area.height);

  if (!source) {
    context.font = getFont(PLACEHOLDER_FONT_WEIGHT, EMPTY_IMAGE_TEXT_SIZE);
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

  const { bgColor, cutoutPositions, quantity, shape, size } = composition;
  const cover = getCoverArea(source, area);
  context.drawImage(source, cover.x, cover.y, cover.width, cover.height);

  context.fillStyle = bgColor;
  cutoutPositions.slice(0, quantity).forEach((position) => {
    traceShape(
      context,
      shape,
      area.x + (position.x / 100) * area.width - size / 2,
      area.y + (position.y / 100) * area.height - size / 2,
      size,
    );
    context.fill();
  });
};

export const drawComposition = (
  context: CanvasRenderingContext2D,
  composition: Composition,
  geometry: Geometry,
  source: ImageSource | null,
) => {
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";

  context.fillStyle = composition.bgColor;
  context.fillRect(0, 0, geometry.width, geometry.height);

  clipArea(context, geometry.text, () =>
    drawTextSection(context, composition, geometry, source),
  );
  clipArea(context, geometry.image, () =>
    drawImageSection(context, composition, geometry.image, source),
  );
};
