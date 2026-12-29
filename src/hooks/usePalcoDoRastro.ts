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
  type TraceMap,
  type TraceScene,
} from "../constants/rastro";
import { drawTrace } from "../render/rastro";
import { toSourcePoint } from "../render/rastro/alvos";
import {
  createExampleSource,
  EXAMPLE_DURATION,
  EXAMPLE_SIZE,
  type ExampleSource,
} from "../render/rastro/exemplo";
import {
  selectTraceScene,
  useRastroStore,
  type TraceClip,
} from "../store/useRastroStore";
import { playRange } from "../utils/reproducao";
import { markTarget } from "./analiseDoRastro";
import { useFontes } from "./useFontes";

const FRAME_INTERVAL = 1000 / 30 - 4;

interface Stage {
  scene: TraceScene;
  map: TraceMap;
  clip: TraceClip | null;
}

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const usePalcoDoRastro = () => {
  const scene = useRastroStore(useShallow(selectTraceScene));
  const clip = useRastroStore((state) => state.clip);
  const map = useRastroStore((state) => state.map);
  const isBusy = useRastroStore((state) => state.processing !== null);
  const isScrubbing = useRastroStore((state) => state.isScrubbing);
  const { readyFont, version } = useFontes(
    scene.font,
    `${scene.word}${getTraceCaption(scene)}`,
  );
  const [isPlaying, setIsPlaying] = useState(() => !prefersReducedMotion());

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<Stage | null>(null);
  const exampleRef = useRef<ExampleSource | null>(null);
  const elapsedRef = useRef(0);
  const shownTimeRef = useRef(0);
  const player = clip?.player ?? null;

  const draw = useCallback(() => {
    const context = canvasRef.current?.getContext("2d");
    const stage = stageRef.current;
    if (!context || !stage) return;

    if (stage.clip) {
      const { video } = stage.clip.player;
      if (!video.videoWidth || video.seeking) return;
      const source = {
        image: video,
        width: video.videoWidth,
        height: video.videoHeight,
      };
      shownTimeRef.current = video.currentTime;
      const time = (video.currentTime - stage.clip.start) * 1000;
      drawTrace(context, source, stage.map, stage.scene, time);
      return;
    }
    exampleRef.current ??= createExampleSource();
    const { source, show } = exampleRef.current;
    show(elapsedRef.current);
    shownTimeRef.current = elapsedRef.current / 1000;
    drawTrace(context, source, stage.map, stage.scene, elapsedRef.current);
  }, []);

  useEffect(() => {
    if (player) return;
    return () => {
      exampleRef.current?.dispose();
      exampleRef.current = null;
    };
  }, [player]);

  useLayoutEffect(() => {
    stageRef.current =
      map && readyFont && !isBusy
        ? { scene: { ...scene, font: readyFont }, map, clip }
        : null;
    draw();
  }, [scene, map, clip, isBusy, readyFont, version, draw]);

  useEffect(() => {
    if (!player || isBusy) return;
    const { video } = player;
    const events = ["seeked", "pause"];
    events.forEach((event) => video.addEventListener(event, draw));
    return () =>
      events.forEach((event) => video.removeEventListener(event, draw));
  }, [player, isBusy, draw]);

  useEffect(() => {
    if (!isPlaying || isBusy || isScrubbing) return;
    if (clip) {
      const { start, length } = clip;
      return playRange(clip.player.video, {
        getRange: () => ({ start, end: start + length }),
        onFrame: draw,
        onBlocked: () => setIsPlaying(false),
      });
    }

    let animationId = 0;
    let lastTime = performance.now();
    const tick = (now: number) => {
      animationId = requestAnimationFrame(tick);
      if (now - lastTime < FRAME_INTERVAL) return;
      elapsedRef.current =
        (elapsedRef.current + now - lastTime) % EXAMPLE_DURATION;
      lastTime = now;
      draw();
    };
    animationId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animationId);
  }, [clip, isPlaying, isBusy, isScrubbing, draw]);

  const pickTarget = (point: { x: number; y: number }) => {
    const video = clip?.player.video;
    const source = video
      ? { width: video.videoWidth, height: video.videoHeight }
      : EXAMPLE_SIZE;
    const position = toSourcePoint(point, source, TRACE_SIZES[scene.format]);
    setIsPlaying(false);
    void markTarget({ ...position, time: shownTimeRef.current });
  };

  return {
    canvasRef,
    isPlaying,
    pickTarget,
    togglePlayback: () => setIsPlaying((current) => !current),
  };
};
