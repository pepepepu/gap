import { TRACE_MODE } from "../../constants/modos";
import {
  TARGET_WINDOWS,
  TRACE_SIZES,
  type TargetSetup,
  type TraceScene,
} from "../../constants/rastro";
import { theme } from "../../styles/theme";
import { getArtFont } from "../desenho";
import { getCoverArea } from "./alvos";
import { getPageScale } from "./index";

const LINE_WIDTH = 4;
const PLATE = { width: 60, height: 44 };
const LABEL_SIZE = 32;
const EDGE = 8;

export const getTargetLabel = (id: number) => String(id).padStart(2, "0");

const findNearest = ({ anchors }: TargetSetup, time: number) =>
  [...anchors].sort(
    (first, second) =>
      Math.abs(first.time - time) - Math.abs(second.time - time),
  )[0];

export const drawAnchors = (
  context: CanvasRenderingContext2D,
  source: { width: number; height: number },
  { format, font }: Pick<TraceScene, "format" | "font">,
  targets: TargetSetup[],
  selectedTarget: number | null,
  time: number,
) => {
  const page = TRACE_SIZES[format];
  const cover = getCoverArea(source, page);
  const { ink, background } = theme.colors;

  context.save();
  const scale = getPageScale(context, page);
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.font = getArtFont(font, LABEL_SIZE);
  context.textAlign = "center";
  context.textBaseline = "alphabetic";
  targets.forEach((target) => {
    const anchor = findNearest(target, time);
    if (target.isTracked || !anchor) return;
    const side = Math.max(
      PLATE.width,
      TARGET_WINDOWS[target.size] * Math.max(cover.width, cover.height),
    );
    const left = cover.x + anchor.x * cover.width - side / 2;
    const top = cover.y + anchor.y * cover.height - side / 2;
    context.lineWidth = LINE_WIDTH * 2;
    context.strokeStyle = ink;
    context.strokeRect(left, top, side, side);
    context.lineWidth = LINE_WIDTH;
    context.strokeStyle =
      target.id === selectedTarget ? TRACE_MODE.color : background;
    context.strokeRect(left, top, side, side);

    const plateLeft = Math.min(
      page.width - PLATE.width - EDGE,
      Math.max(EDGE, left - LINE_WIDTH),
    );
    const plateTop =
      top - PLATE.height - LINE_WIDTH >= EDGE
        ? top - PLATE.height - LINE_WIDTH
        : top + side + LINE_WIDTH;
    context.fillStyle = ink;
    context.fillRect(plateLeft, plateTop, PLATE.width, PLATE.height);
    context.fillStyle =
      target.id === selectedTarget ? TRACE_MODE.color : background;
    context.fillText(
      getTargetLabel(target.id),
      plateLeft + PLATE.width / 2,
      plateTop + PLATE.height - 11,
    );
  });
  context.restore();
};
