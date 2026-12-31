import {
  getTraceCaption,
  TRACE_SIZES,
  type PulseState,
  type TraceMap,
  type TraceScene,
  type TraceSource,
} from "../../constants/rastro";
import { STORY_MARGINS } from "../../constants/retrospectiva";
import { getArtFont } from "../desenho";
import type { Area } from "../geometria";
import { getReadableColor } from "../../utils/cor";
import { ensureVisible, getTextColor } from "../retrospectiva/cores";
import { drawPageGrain } from "../retrospectiva/graoDaPagina";
import { getCoverArea, placeTargets } from "./alvos";
import {
  drawLinks,
  drawMark,
  getFrameArea,
  getLinks,
  getMarkColor,
  type Link,
  type MarkedTarget,
} from "./marcas";
import { getPulseState } from "./pulso";

const VEIL_OPACITY = 0.62;
const GRAY_CONTRAST = 0.8;
const GRAIN_INTERVAL = 200;
const CAPTION_SIZE = 30;
const CAPTION_PADDING = 14;
const CAPTION_MARGIN = 56;
const EDGE = 4;
const LINK_EDGE = 2;

type Page = { width: number; height: number };

const drawSource = (
  context: CanvasRenderingContext2D,
  { image }: TraceSource,
  { x, y, width, height }: Area,
) => context.drawImage(image, x, y, width, height);

const fillPage = (
  context: CanvasRenderingContext2D,
  { width, height }: Page,
  color: string,
) => {
  context.fillStyle = color;
  context.fillRect(0, 0, width, height);
};

const drawGray = (context: CanvasRenderingContext2D, page: Page) => {
  context.globalCompositeOperation = "saturation";
  fillPage(context, page, "rgb(128, 128, 128)");
  context.globalCompositeOperation = "overlay";
  context.globalAlpha = GRAY_CONTRAST;
  context.drawImage(context.canvas, 0, 0, page.width, page.height);
  context.globalAlpha = 1;
  context.globalCompositeOperation = "source-over";
};

const drawCutouts = (
  context: CanvasRenderingContext2D,
  source: TraceSource,
  cover: Area,
  targets: MarkedTarget[],
) => {
  if (targets.length === 0) return;
  context.save();
  context.beginPath();
  targets.forEach(({ frame }) =>
    context.rect(frame.x, frame.y, frame.width, frame.height),
  );
  context.clip();
  drawSource(context, source, cover);
  context.restore();
};

const drawSurface = (
  context: CanvasRenderingContext2D,
  source: TraceSource,
  { background, paperColor }: TraceScene,
  page: Page,
  cover: Area,
  targets: MarkedTarget[],
) => {
  if (background === "vazado") {
    fillPage(context, page, paperColor);
    drawCutouts(context, source, cover, targets);
    return;
  }
  drawSource(context, source, cover);
  if (background === "pb") drawGray(context, page);
  if (background === "escurecido") {
    context.globalAlpha = VEIL_OPACITY;
    fillPage(context, page, paperColor);
    context.globalAlpha = 1;
  }
};

const drawCaption = (
  context: CanvasRenderingContext2D,
  scene: TraceScene,
  { width, height }: Page,
) => {
  const caption = getTraceCaption(scene);
  const margin =
    scene.format === "9:16" ? STORY_MARGINS.bottom + 16 : CAPTION_MARGIN;
  const baseline = height - margin;
  context.font = getArtFont(scene.font, CAPTION_SIZE);
  context.textAlign = "center";
  context.textBaseline = "alphabetic";
  const plateWidth = context.measureText(caption).width + CAPTION_PADDING * 2;
  context.fillStyle = scene.paperColor;
  context.fillRect((width - plateWidth) / 2, baseline - 32, plateWidth, 46);
  context.fillStyle = getTextColor(scene.paperColor);
  context.fillText(caption, width / 2, baseline);
};

const applyPulse = (scene: TraceScene, state: PulseState): TraceScene => ({
  ...scene,
  background: state,
  paperColor: scene.pulseColor,
  hasLinks: scene.hasLinks && state === "video",
});

const drawLinkEdges = (context: CanvasRenderingContext2D, links: Link[]) =>
  drawLinks(
    context,
    links.map((link) => ({ ...link, color: getReadableColor(link.color) })),
    LINK_EDGE,
  );

const drawMarkEdge = (
  context: CanvasRenderingContext2D,
  target: MarkedTarget,
  scene: TraceScene,
) => {
  context.save();
  context.translate(EDGE, EDGE);
  drawMark(
    context,
    { ...target, color: getReadableColor(target.color) },
    scene,
  );
  context.restore();
};

export const getPageScale = (
  { canvas }: CanvasRenderingContext2D,
  page: Page,
) => (canvas.width || page.width) / page.width;

const preparePage = (context: CanvasRenderingContext2D, page: Page) => {
  const scale = getPageScale(context, page);
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.globalAlpha = 1;
  context.globalCompositeOperation = "source-over";
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = scale < 1 ? "medium" : "high";
  return scale;
};

export const drawPlainFrame = (
  context: CanvasRenderingContext2D,
  source: TraceSource,
  format: TraceScene["format"],
) => {
  const page = TRACE_SIZES[format];
  context.save();
  preparePage(context, page);
  drawSource(context, source, getCoverArea(source, page));
  context.restore();
};

export const drawTrace = (
  context: CanvasRenderingContext2D,
  source: TraceSource,
  map: TraceMap,
  settings: TraceScene,
  timeMs: number,
  clockMs = timeMs,
) => {
  const pulse =
    settings.background === "pulso" ? getPulseState(clockMs, settings) : null;
  const scene = pulse ? applyPulse(settings, pulse) : settings;
  const { paperColor } = scene;
  const getColor = (id: number) => {
    const color = getMarkColor(scene, id);
    return pulse === "vazado"
      ? ensureVisible(color, paperColor, getTextColor(paperColor))
      : color;
  };
  const page = TRACE_SIZES[scene.format];
  const cover = getCoverArea(source, page);
  const targets = placeTargets(map, timeMs, scene, cover, page).map(
    (target): MarkedTarget => ({
      ...target,
      frame: getFrameArea(target.area, scene.markSize),
      color: getColor(target.id),
    }),
  );

  context.save();
  const scale = preparePage(context, page);
  drawSurface(context, source, scene, page, cover, targets);
  if (scene.hasLinks) {
    const links = getLinks(targets, page, map.hasFixedOrder);
    if (pulse === "video") drawLinkEdges(context, links);
    drawLinks(context, links);
  }
  targets.forEach((target) => {
    if (pulse === "video") drawMarkEdge(context, target, scene);
    drawMark(context, target, scene);
  });
  if (scene.hasCaption) drawCaption(context, scene, page);
  drawPageGrain(
    context,
    scene.grain,
    Math.max(0, Math.floor(timeMs / GRAIN_INTERVAL)),
    scale,
  );
  context.restore();
};
