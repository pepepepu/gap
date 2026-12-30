import type { Composition } from "../constants/composicao";
import { getChannels, getLuminance } from "../utils/cor";
import { releaseCanvas } from "../utils/imagem";
import type { PhotoPainter } from "./acabamento";
import type { ImageSource } from "./desenho";
import { getPhotoArea } from "./foto";
import type { Area } from "./geometria";
import { getFrameVersion } from "./quadro";

const MAP_SIZE = 640;
const REDUCED_MAP_SIZE = 256;
const REDUCED_PIXEL = 1.5;
const DOT_SPACING = 5.5;
const MIN_DOT = 0.09;

interface LuminanceMap {
  version: number;
  maxSize: number;
  width: number;
  height: number;
  values: Uint8Array;
}

export interface PhotoLayer {
  canvas: HTMLCanvasElement;
  helper: HTMLCanvasElement;
  mask: ImageData | null;
  key: unknown[];
  isReduced: boolean;
  isAnimated: boolean;
}

interface DotMask {
  alpha: Uint8ClampedArray;
  pixels: Uint32Array;
  width: number;
  height: number;
}

interface LayerScene {
  context: CanvasRenderingContext2D;
  layer: PhotoLayer;
  composition: Composition;
  source: ImageSource;
  area: Area;
  bounds: Area;
  photo: Area;
}

const luminanceMaps = new WeakMap<ImageSource, LuminanceMap>();

export const createPhotoLayer = (): PhotoLayer => ({
  canvas: document.createElement("canvas"),
  helper: document.createElement("canvas"),
  mask: null,
  key: [],
  isReduced: false,
  isAnimated: false,
});

export const releasePhotoLayer = (layer: PhotoLayer) => {
  [layer.canvas, layer.helper].forEach(releaseCanvas);
  layer.mask = null;
  layer.key = [];
};

const clearCanvas = (
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
) => {
  const context = canvas.getContext("2d");
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
    return context;
  }
  if (!context) return null;

  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalCompositeOperation = "source-over";
  context.globalAlpha = 1;
  context.clearRect(0, 0, width, height);
  return context;
};

let sampler: HTMLCanvasElement | null = null;

const createLuminanceMap = (
  source: ImageSource,
  maxSize: number,
): LuminanceMap => {
  const scale = Math.min(1, maxSize / Math.max(source.width, source.height));
  const width = Math.max(1, Math.round(source.width * scale));
  const height = Math.max(1, Math.round(source.height * scale));
  const values = new Uint8Array(width * height).fill(255);
  const map = {
    version: getFrameVersion(source),
    maxSize,
    width,
    height,
    values,
  };

  sampler ??= document.createElement("canvas");
  const context = sampler.getContext("2d", { willReadFrequently: true });
  if (!context) return map;
  sampler.width = width;
  sampler.height = height;

  context.imageSmoothingQuality = "high";
  context.drawImage(source, 0, 0, width, height);
  const { data } = context.getImageData(0, 0, width, height);
  for (let index = 0; index < values.length; index += 1) {
    const offset = index * 4;
    const alpha = data[offset + 3] / 255;
    const tone =
      0.299 * data[offset] +
      0.587 * data[offset + 1] +
      0.114 * data[offset + 2];
    values[index] = tone * alpha + 255 * (1 - alpha);
  }
  return map;
};

const getLuminanceMap = (source: ImageSource, maxSize: number) => {
  const cached = luminanceMaps.get(source);
  if (
    cached?.maxSize === maxSize &&
    cached.version === getFrameVersion(source)
  ) {
    return cached;
  }
  const map = createLuminanceMap(source, maxSize);
  luminanceMaps.set(source, map);
  return map;
};

const fillWith = (
  { context, bounds }: LayerScene,
  operation: GlobalCompositeOperation,
  color: string,
) => {
  context.globalCompositeOperation = operation;
  context.fillStyle = color;
  context.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);
  context.globalCompositeOperation = "source-over";
};

const drawLayerOver = (
  { context }: LayerScene,
  canvas: HTMLCanvasElement,
  operation: GlobalCompositeOperation,
  opacity: number,
) => {
  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalCompositeOperation = operation;
  context.globalAlpha = opacity;
  context.drawImage(canvas, 0, 0);
  context.restore();
};

const applyGray = (scene: LayerScene, contrast: number) => {
  fillWith(scene, "saturation", "rgb(128, 128, 128)");
  drawLayerOver(scene, scene.layer.canvas, "overlay", contrast);
};

const toRgb = (channels: number[]) => `rgb(${channels.join(", ")})`;

const applyDuotone = (scene: LayerScene) => {
  const { bgColor, textColor } = scene.composition;
  const isDarkText = getLuminance(textColor) <= getLuminance(bgColor);
  const dark = getChannels(isDarkText ? textColor : bgColor);
  const light = getChannels(isDarkText ? bgColor : textColor);
  const base = dark.map((value, index) => Math.min(value, light[index]));
  const rising = dark.map((value, index) => Math.max(0, light[index] - value));
  const falling = dark.map((value, index) => Math.max(0, value - light[index]));

  applyGray(scene, 0.35);

  const { canvas, helper } = scene.layer;
  const helperContext = falling.some((value) => value > 0)
    ? clearCanvas(helper, canvas.width, canvas.height)
    : null;
  if (helperContext) {
    helperContext.drawImage(canvas, 0, 0);
    helperContext.globalCompositeOperation = "difference";
    helperContext.fillStyle = "rgb(255, 255, 255)";
    helperContext.fillRect(0, 0, helper.width, helper.height);
    helperContext.globalCompositeOperation = "multiply";
    helperContext.fillStyle = toRgb(falling);
    helperContext.fillRect(0, 0, helper.width, helper.height);
  }

  fillWith(scene, "multiply", toRgb(rising));
  fillWith(scene, "lighter", toRgb(base));
  if (helperContext) drawLayerOver(scene, helper, "lighter", 1);
};

const addCoverage = (
  { alpha, width }: DotMask,
  row: number,
  from: number,
  to: number,
  { x, radius }: { x: number; radius: number },
  distanceY: number,
) => {
  const start = Math.max(0, from);
  const end = Math.min(width, to);
  for (let column = start; column < end; column += 1) {
    const distance = Math.sqrt((column + 0.5 - x) ** 2 + distanceY);
    const coverage = radius + 0.5 - distance;
    if (coverage > 0) alpha[(row * width + column) * 4 + 3] += coverage * 255;
  }
};

const stampDot = (mask: DotMask, x: number, y: number, radius: number) => {
  const { pixels, width, height } = mask;
  const dot = { x, radius };
  const inner = Math.max(0, radius - 0.5) ** 2;
  const outer = (radius + 0.5) ** 2;
  const top = Math.max(0, Math.floor(y - radius - 0.5));
  const bottom = Math.min(height, Math.ceil(y + radius + 0.5));

  for (let row = top; row < bottom; row += 1) {
    const distanceY = (row + 0.5 - y) ** 2;
    if (distanceY >= outer) continue;

    const reach = Math.sqrt(outer - distanceY);
    const left = Math.floor(x - reach);
    const right = Math.ceil(x + reach);
    if (distanceY >= inner) {
      addCoverage(mask, row, left, right, dot, distanceY);
      continue;
    }

    const solid = Math.sqrt(inner - distanceY);
    const solidLeft = Math.ceil(x - solid - 0.5);
    const solidRight = Math.max(solidLeft, Math.floor(x + solid + 0.5));
    addCoverage(mask, row, left, solidLeft, dot, distanceY);
    addCoverage(mask, row, solidRight, right, dot, distanceY);

    const start = row * width + Math.max(0, solidLeft);
    const end = row * width + Math.min(width, solidRight);
    for (let index = start; index < end; index += 1) {
      pixels[index] = 0xffffffff;
    }
  }
};

const createDotMask = (
  { layer, source, area, bounds, photo }: LayerScene,
  pixel: number,
) => {
  const { canvas, helper } = layer;
  const context = clearCanvas(helper, canvas.width, canvas.height);
  if (!context) return;

  const map = getLuminanceMap(
    source,
    layer.isReduced ? REDUCED_MAP_SIZE : MAP_SIZE,
  );
  const canReuse =
    layer.mask?.width === canvas.width && layer.mask.height === canvas.height;
  const image =
    canReuse && layer.mask
      ? layer.mask
      : context.createImageData(canvas.width, canvas.height);
  if (canReuse) image.data.fill(0);
  layer.mask = layer.isReduced || layer.isAnimated ? image : null;
  const mask: DotMask = {
    alpha: image.data,
    pixels: new Uint32Array(image.data.buffer),
    width: image.width,
    height: image.height,
  };
  const rowStep = DOT_SPACING / 2;
  const top = Math.max(bounds.y, photo.y);
  const bottom = Math.min(bounds.y + bounds.height, photo.y + photo.height);
  const left = Math.max(bounds.x, photo.x);
  const right = Math.min(bounds.x + bounds.width, photo.x + photo.width);
  const firstRow = Math.floor((top - area.y) / rowStep) - 1;
  const lastRow = Math.ceil((bottom - area.y) / rowStep) + 1;
  const firstColumn = Math.floor((left - area.x) / DOT_SPACING) - 1;
  const lastColumn = Math.ceil((right - area.x) / DOT_SPACING) + 1;

  for (let row = firstRow; row <= lastRow; row += 1) {
    const y = area.y + row * rowStep;
    const mapY = Math.min(
      map.height - 1,
      Math.max(0, Math.floor(((y - photo.y) / photo.height) * map.height)),
    );
    const shift = row % 2 === 0 ? 0 : DOT_SPACING / 2;

    for (let column = firstColumn; column <= lastColumn; column += 1) {
      const x = area.x + column * DOT_SPACING + shift;
      const mapX = Math.min(
        map.width - 1,
        Math.max(0, Math.floor(((x - photo.x) / photo.width) * map.width)),
      );
      const darkness = 1 - map.values[mapY * map.width + mapX] / 255;
      const radius =
        DOT_SPACING * Math.max(MIN_DOT, 0.54 * Math.sqrt(darkness));
      stampDot(
        mask,
        (x - bounds.x) * pixel,
        (y - bounds.y) * pixel,
        radius * pixel,
      );
    }
  }
  context.putImageData(image, 0, 0);
};

const applyHalftone = (scene: LayerScene, pixel: number) => {
  const { composition, context, layer, photo, source } = scene;
  drawLayerOver(scene, layer.canvas, "overlay", 0.45);

  createDotMask(scene, pixel);
  drawLayerOver(scene, layer.helper, "destination-in", 1);

  context.globalCompositeOperation = "destination-over";
  context.globalAlpha = 0.28;
  context.drawImage(source, photo.x, photo.y, photo.width, photo.height);
  context.globalAlpha = 1;
  fillWith(scene, "destination-over", composition.bgColor);
};

const renderLayer = (
  layer: PhotoLayer,
  composition: Composition,
  source: ImageSource,
  area: Area,
  bounds: Area,
  pixel: number,
) => {
  const width = Math.max(1, Math.ceil(bounds.width * pixel));
  const height = Math.max(1, Math.ceil(bounds.height * pixel));
  const { bgColor, photoView, print, textColor } = composition;
  const photo = getPhotoArea(photoView, source, area);
  const key = [
    source,
    getFrameVersion(source),
    layer.isReduced,
    print,
    bgColor,
    textColor,
    width,
    height,
    ...[photo.x - area.x, photo.y - area.y, photo.width, photo.height],
  ];
  if (
    key.length === layer.key.length &&
    key.every((value, index) => value === layer.key[index])
  ) {
    return;
  }

  const context = clearCanvas(layer.canvas, width, height);
  if (!context) return;
  layer.key = key;

  context.save();
  context.setTransform(
    pixel,
    0,
    0,
    pixel,
    -bounds.x * pixel,
    -bounds.y * pixel,
  );
  context.imageSmoothingQuality = layer.isReduced ? "medium" : "high";
  context.beginPath();
  context.rect(photo.x, photo.y, photo.width, photo.height);
  context.clip();

  const scene = { context, layer, composition, source, area, bounds, photo };
  fillWith(scene, "source-over", bgColor);
  context.drawImage(source, photo.x, photo.y, photo.width, photo.height);

  if (print === "pb") applyGray(scene, 0.8);
  if (print === "duotone") applyDuotone(scene);
  if (print === "meiotom") applyHalftone(scene, pixel);
  context.restore();
};

export const createPhotoPainter = (
  context: CanvasRenderingContext2D,
  composition: Composition,
  area: Area,
  source: ImageSource,
  layer: PhotoLayer,
): PhotoPainter => {
  if (composition.print === "nenhum") {
    if (layer.key.length > 0) releasePhotoLayer(layer);

    return (target, targetArea) => {
      const photo = getPhotoArea(composition.photoView, source, targetArea);
      target.drawImage(source, photo.x, photo.y, photo.width, photo.height);
    };
  }

  const margin = composition.size / 2;
  const bounds: Area = {
    x: area.x - margin,
    y: area.y - margin,
    width: area.width + margin * 2,
    height: area.height + margin * 2,
  };
  const outputPixel = context.getTransform().a;
  const pixel = layer.isReduced
    ? Math.min(outputPixel, REDUCED_PIXEL)
    : outputPixel;
  renderLayer(layer, composition, source, area, bounds, pixel);

  return (target, targetArea) => {
    const scale = targetArea.width / area.width;
    target.drawImage(
      layer.canvas,
      targetArea.x - margin * scale,
      targetArea.y - margin * scale,
      (layer.canvas.width / pixel) * scale,
      (layer.canvas.height / pixel) * scale,
    );
  };
};
