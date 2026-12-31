import type { Trim } from "../../constants/clipe";
import {
  getTraceCaption,
  TRACE_FILE_NAME,
  TRACE_SIZES,
  type TraceMap,
  type TraceScene,
} from "../../constants/rastro";
import { seekVideo, type ClipPlayer } from "../../utils/clipe";
import { keepCanvasActive, type VideoRecipe } from "../../utils/gravacao";
import { createFrameFeed, type FrameFeed } from "../../utils/quadros";
import { loadFonts } from "../fontes";
import { createExampleSource, EXAMPLE_DURATION } from "./exemplo";
import { drawTrace } from "./index";

const LIVE_SCALE = 2 / 3;

const getSceneText = (scene: TraceScene) =>
  `${scene.word}${getTraceCaption(scene)}0123456789`;

export const createExampleRecipe = (
  map: TraceMap,
  scene: TraceScene,
): VideoRecipe => ({
  ...TRACE_SIZES[scene.format],
  duration: EXAMPLE_DURATION,
  getFileName: () => TRACE_FILE_NAME,
  open: async (context) => {
    await loadFonts(scene.font, getSceneText(scene));
    const { source, show, dispose } = createExampleSource();
    return {
      drawFrame: (time) => {
        show(time);
        drawTrace(context, source, map, scene, time);
      },
      dispose,
    };
  },
});

export const createTraceRecipe = (
  player: ClipPlayer,
  { start, length }: Trim,
  map: TraceMap,
  scene: TraceScene,
): VideoRecipe => ({
  ...TRACE_SIZES[scene.format],
  duration: length * 1000,
  getFileName: () => TRACE_FILE_NAME,
  open: async (context, signal) => {
    await loadFonts(scene.font, getSceneText(scene));
    const { video } = player;
    const source = {
      image: video,
      width: video.videoWidth,
      height: video.videoHeight,
    };
    let lastTime = -1;
    let feed: FrameFeed | null = null;
    const releaseFeed = () => {
      feed?.dispose();
      feed = null;
    };

    const drawLive = () =>
      drawTrace(
        context,
        source,
        map,
        scene,
        Math.max(0, video.currentTime - start) * 1000,
      );

    const reduceSize = () => {
      const { canvas } = context;
      const { width, height } = TRACE_SIZES[scene.format];
      canvas.width = width * LIVE_SCALE;
      canvas.height = height * LIVE_SCALE;
    };

    return {
      renderFrame: async (time) => {
        feed ??= await createFrameFeed(player, start, signal);
        const { canvas } = feed;
        const pictureTime = await feed.read(start + time / 1000);
        drawTrace(
          context,
          { image: canvas, width: canvas.width, height: canvas.height },
          map,
          scene,
          Math.max(0, pictureTime - start) * 1000,
          time,
        );
      },
      prepareAttempt: async () => {
        releaseFeed();
        lastTime = -1;
        await seekVideo(video, start, signal);
        reduceSize();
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
        drawLive();
      },
      dispose: () => {
        releaseFeed();
        video.pause();
      },
    };
  },
});
