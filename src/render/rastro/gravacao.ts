import type { Trim } from "../../constants/clipe";
import {
  getTraceCaption,
  TRACE_FILE_NAME,
  TRACE_SIZES,
  type TraceMap,
  type TraceScene,
} from "../../constants/rastro";
import { seekVideo } from "../../utils/clipe";
import { keepCanvasActive, type VideoRecipe } from "../../utils/gravacao";
import { loadFonts } from "../fontes";
import { createExampleSource, EXAMPLE_DURATION } from "./exemplo";
import { drawTrace } from "./index";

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
  video: HTMLVideoElement,
  { start, length }: Trim,
  map: TraceMap,
  scene: TraceScene,
): VideoRecipe => ({
  ...TRACE_SIZES[scene.format],
  duration: length * 1000,
  getFileName: () => TRACE_FILE_NAME,
  open: async (context, signal) => {
    await loadFonts(scene.font, getSceneText(scene));
    const source = {
      image: video,
      width: video.videoWidth,
      height: video.videoHeight,
    };
    let lastTime = -1;

    return {
      prepareAttempt: async () => {
        lastTime = -1;
        await seekVideo(video, start, signal);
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
        drawTrace(
          context,
          source,
          map,
          scene,
          Math.max(0, time - start) * 1000,
        );
      },
      dispose: () => video.pause(),
    };
  },
});
