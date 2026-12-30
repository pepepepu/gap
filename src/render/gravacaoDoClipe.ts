import type { Trim } from "../constants/clipe";
import type { Composition } from "../constants/composicao";
import { copyVideoFrame, seekVideo, type ClipPlayer } from "../utils/clipe";
import { getWords } from "../utils/composicao";
import { keepCanvasActive, type VideoRecipe } from "../utils/gravacao";
import { releaseCanvas } from "../utils/imagem";
import { createFrameFeed, type FrameFeed } from "../utils/quadros";
import { drawComposition } from "./desenho";
import { loadFonts } from "./fontes";
import { getGeometry } from "./geometria";
import { createPhotoLayer, releasePhotoLayer } from "./impressao";
import { publishFrame } from "./quadro";

const SHORT_SIDE = 1080;
const MAX_FRAME_SIZE = 1920;
const FRAME_BUDGET = 24;
const SAMPLE_COUNT = 3;

export const createClipRecipe = (
  composition: Composition,
  player: ClipPlayer,
  { start, length }: Trim,
): VideoRecipe => {
  const { video } = player;
  const { font, format, orientation, order, text } = composition;
  const geometry = getGeometry(format, orientation, order);
  const scale = SHORT_SIDE / Math.min(geometry.width, geometry.height);

  return {
    width: Math.round(geometry.width * scale),
    height: Math.round(geometry.height * scale),
    duration: length * 1000,
    getFileName: () => "gap-video",
    open: async (context, signal) => {
      await loadFonts(font, getWords(text).join(" "));
      const frame = document.createElement("canvas");
      const layer = createPhotoLayer();
      layer.isAnimated = true;
      let feed: FrameFeed | null = null;
      let lastTime = -1;
      let isMeasured = false;

      const drawPicture = (
        target: CanvasRenderingContext2D,
        picture: HTMLCanvasElement,
      ) => {
        publishFrame(picture);
        target.setTransform(scale, 0, 0, scale, 0, 0);
        drawComposition(target, composition, geometry, picture, layer);
      };
      const drawCurrentFrame = (target: CanvasRenderingContext2D) => {
        copyVideoFrame(player, frame, MAX_FRAME_SIZE);
        drawPicture(target, frame);
      };
      const releaseFeed = () => {
        feed?.dispose();
        feed = null;
      };

      const chooseQuality = () => {
        if (isMeasured) return;
        isMeasured = true;
        const sample = document.createElement("canvas");
        sample.width = context.canvas.width;
        sample.height = context.canvas.height;
        const target = sample.getContext("2d");
        if (!target) return;
        const times = Array.from({ length: SAMPLE_COUNT }, () => {
          const startTime = performance.now();
          drawCurrentFrame(target);
          target.getImageData(0, 0, 1, 1);
          return performance.now() - startTime;
        });
        layer.isReduced = Math.min(...times) > FRAME_BUDGET;
        releaseCanvas(sample);
      };

      return {
        renderFrame: async (time) => {
          feed ??= await createFrameFeed(player, start, signal);
          const pictureTime = await feed.read(start + time / 1000);
          if (pictureTime === lastTime) return;
          lastTime = pictureTime;
          drawPicture(context, feed.canvas);
        },
        prepareAttempt: async () => {
          releaseFeed();
          lastTime = -1;
          await seekVideo(video, start, signal);
          chooseQuality();
        },
        start: () => video.play(),
        getElapsed: () =>
          video.ended
            ? length * 1000
            : Math.max(0, video.currentTime - start) * 1000,
        drawFrame: () => {
          const time = video.currentTime;
          if (time === lastTime || time >= start + length) {
            keepCanvasActive(context);
            return;
          }
          lastTime = time;
          drawCurrentFrame(context);
        },
        dispose: () => {
          releaseFeed();
          video.pause();
          releasePhotoLayer(layer);
          releaseCanvas(frame);
        },
      };
    },
  };
};
