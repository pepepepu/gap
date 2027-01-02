import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useShallow } from "zustand/react/shallow";
import {
  getTraceCaption,
  TRACE_SIZES,
  type SourceFrame,
  type TargetSetup,
  type TraceMap,
  type TraceScene,
} from "../constants/rastro";
import { drawPlainFrame, drawTrace } from "../render/rastro";
import { toSourcePoint } from "../render/rastro/alvos";
import { drawAnchors } from "../render/rastro/ancoras";
import { EXAMPLE_SIZE } from "../render/rastro/exemplo";
import {
  selectMedia,
  selectTraceScene,
  useRastroStore,
  type TraceMedia,
} from "../store/useRastroStore";
import { theme } from "../styles/theme";
import { moveVideo, seekVideo } from "../utils/clipe";
import { fitPreview } from "../utils/previa";
import { playRange } from "../utils/reproducao";
import { markTarget } from "./analiseDoRastro";
import { useFontes } from "./useFontes";

interface Stage {
  isTarget: boolean;
  targets: TargetSetup[];
  selectedTarget: number | null;
  scene: TraceScene;
  map: TraceMap;
  media: TraceMedia | null;
}

const NO_TARGETS: TargetSetup[] = [];
const VIEW_TIME_STEP = 0.1;

const hasPicture = (video: HTMLVideoElement) =>
  video.videoWidth > 0 &&
  video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA;

const fillStage = (context: CanvasRenderingContext2D) => {
  const { width, height } = context.canvas;
  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalAlpha = 1;
  context.globalCompositeOperation = "source-over";
  context.fillStyle = theme.colors.ink;
  context.fillRect(0, 0, width, height);
  context.restore();
};

const readContainer = ({ parentElement }: HTMLCanvasElement) => ({
  width: parentElement?.clientWidth ?? 0,
  height: parentElement?.clientHeight ?? 0,
});

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const usePalcoDoRastro = () => {
  const scene = useRastroStore(useShallow(selectTraceScene));
  const media = useRastroStore(selectMedia);
  const isExample = useRastroStore((state) => state.clip === null);
  const map = useRastroStore((state) => state.map);
  const isBusy = useRastroStore((state) => state.processing !== null);
  const isScrubbing = useRastroStore((state) => state.isScrubbing);
  const isTarget = useRastroStore((state) => state.detection === "alvo");
  const targets = useRastroStore((state) => state.targets);
  const selectedTarget = useRastroStore((state) => state.selectedTarget);
  const setViewTime = useRastroStore((state) => state.setViewTime);
  const { readyFont, version } = useFontes(
    scene.font,
    `${scene.word}${getTraceCaption(scene)}`,
  );
  const [isPlaying, setIsPlaying] = useState(() => !prefersReducedMotion());

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<Stage | null>(null);
  const shownTimeRef = useRef(0);
  const containerRef = useRef<{ width: number; height: number } | null>(null);
  const player = media?.player ?? null;

  const finishDrawing = useCallback(
    (
      context: CanvasRenderingContext2D,
      source: SourceFrame,
      stage: Stage,
      time: number,
      viewTime: number,
    ) => {
      if (stage.targets.length > 0) {
        const { scene, targets, selectedTarget } = stage;
        drawAnchors(context, source, scene, targets, selectedTarget, time);
      }
      if (!stage.isTarget) return;
      const rounded =
        Math.round(Math.max(0, viewTime) / VIEW_TIME_STEP) * VIEW_TIME_STEP;
      setViewTime(Number(rounded.toFixed(1)));
    },
    [setViewTime],
  );

  const draw = useCallback(
    (frameTime?: number) => {
      const canvas = canvasRef.current;
      const context = canvas?.getContext("2d");
      const stage = stageRef.current;
      if (!canvas || !context || !stage) return;
      const { format } = stage.scene;
      const container = (containerRef.current ??= readContainer(canvas));
      fitPreview(canvas, TRACE_SIZES[format], container);

      if (!stage.media) {
        fillStage(context);
        return;
      }
      const { player, start, focus } = stage.media;
      const { video } = player;
      if (video.seeking) return;
      if (!hasPicture(video)) {
        fillStage(context);
        return;
      }
      const source = {
        image: video,
        width: video.videoWidth,
        height: video.videoHeight,
        focusY: focus?.[format],
      };
      if (useRastroStore.getState().isScrubbing) {
        drawPlainFrame(context, source, format);
        return;
      }
      const shownTime = Math.max(start, frameTime ?? video.currentTime);
      shownTimeRef.current = shownTime;
      const time = (shownTime - start) * 1000;
      drawTrace(context, source, stage.map, stage.scene, time);
      finishDrawing(context, source, stage, shownTime, time / 1000);
    },
    [finishDrawing],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas?.parentElement) return;
    const observer = new ResizeObserver(() => {
      containerRef.current = readContainer(canvas);
      draw();
    });
    observer.observe(canvas.parentElement);
    return () => observer.disconnect();
  }, [draw]);

  useEffect(() => {
    if (!player || !isExample || !prefersReducedMotion()) return;
    const controller = new AbortController();
    seekVideo(player.video, 0, controller.signal).catch(() => undefined);
    return () => controller.abort();
  }, [player, isExample]);

  useLayoutEffect(() => {
    stageRef.current =
      map && readyFont && !isBusy
        ? {
            scene: { ...scene, font: readyFont },
            map,
            media,
            selectedTarget,
            isTarget,
            targets: isTarget ? targets : NO_TARGETS,
          }
        : null;
    draw();
  }, [
    scene,
    map,
    media,
    isBusy,
    isScrubbing,
    readyFont,
    version,
    isTarget,
    targets,
    selectedTarget,
    draw,
  ]);

  useEffect(
    () =>
      useRastroStore.subscribe((state, previous) => {
        const { requestedTime } = state;
        if (!requestedTime || requestedTime === previous.requestedTime) return;
        setIsPlaying(false);
        const current = selectMedia(state);
        if (!current) return;
        const { player, start } = current;
        moveVideo(player.video, start + requestedTime.time);
      }),
    [],
  );

  useEffect(() => {
    if (!player || isBusy) return;
    const { video } = player;
    const events = ["loadeddata", "seeked", "pause"];
    const redraw = () => draw();
    events.forEach((event) => video.addEventListener(event, redraw));
    return () =>
      events.forEach((event) => video.removeEventListener(event, redraw));
  }, [player, isBusy, draw]);

  useEffect(() => {
    if (!media || !isPlaying || isBusy || isScrubbing) return;
    const { start, length, player } = media;
    return playRange(player.video, {
      getRange: () => ({ start, end: start + length }),
      onFrame: draw,
      onBlocked: () => setIsPlaying(false),
      isLoop: isExample,
    });
  }, [media, isExample, isPlaying, isBusy, isScrubbing, draw]);

  const pickTarget = (point: { x: number; y: number }) => {
    const video = player?.video;
    const source = video
      ? {
          width: video.videoWidth,
          height: video.videoHeight,
          focusY: media?.focus?.[scene.format],
        }
      : EXAMPLE_SIZE;
    const position = toSourcePoint(point, source, TRACE_SIZES[scene.format]);
    setIsPlaying(false);
    markTarget({ ...position, time: shownTimeRef.current });
  };

  return {
    canvasRef,
    isPlaying,
    pickTarget,
    togglePlayback: () => setIsPlaying((current) => !current),
  };
};
