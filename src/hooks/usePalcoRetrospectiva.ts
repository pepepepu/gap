import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useShallow } from "zustand/react/shallow";
import {
  getCaption,
  type RetrospectiveScene,
} from "../constants/retrospectiva";
import { drawRetrospective } from "../render/retrospectiva";
import { drawScrubFrame } from "../render/retrospectiva/varredura";
import { getFinalTime, getFrameKey } from "../render/retrospectiva/tempo";
import {
  selectScene,
  useRetrospectivaStore,
} from "../store/useRetrospectivaStore";
import { useFontes } from "./useFontes";

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const usePalcoRetrospectiva = (isSuspended: boolean) => {
  const scrub = useRetrospectivaStore((state) => state.scrub);
  const scene = useRetrospectivaStore(useShallow(selectScene));
  const {
    font,
    leftText,
    rightText,
    photos,
    coverId,
    model,
    choreography,
    duration,
    pace,
    coverPause,
  } = scene;
  const { readyFont, version } = useFontes(
    font,
    `${leftText}${rightText}${getCaption(scene)}`,
  );
  const [isPlaying, setIsPlaying] = useState(() => !prefersReducedMotion());

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<RetrospectiveScene | null>(null);
  const elapsedRef = useRef(0);
  const frameRef = useRef("");
  const isScrubbing = scrub !== null;
  const hasPhotos = photos.length > 0;
  const layoutKey = [model, choreography, duration, pace, coverPause].join();
  const previousRef = useRef({ hasPhotos, coverId, layoutKey });

  const draw = useCallback((isForced: boolean) => {
    const context = canvasRef.current?.getContext("2d");
    const currentScene = sceneRef.current;
    if (!context || !currentScene) return;

    const frame = getFrameKey(currentScene, elapsedRef.current);
    if (!isForced && frame === frameRef.current) return;
    frameRef.current = frame;
    drawRetrospective(context, currentScene, elapsedRef.current);
  }, []);

  useLayoutEffect(() => {
    const previous = previousRef.current;
    const hasRestarted =
      previous.hasPhotos !== hasPhotos || previous.layoutKey !== layoutKey;
    const hasNewCover = coverId !== null && previous.coverId !== coverId;
    if (hasNewCover || (hasRestarted && !isPlaying)) {
      elapsedRef.current = getFinalTime(scene);
    } else if (hasRestarted) {
      elapsedRef.current = 0;
    }
    previousRef.current = { hasPhotos, coverId, layoutKey };

    if (!readyFont) return;
    sceneRef.current = { ...scene, font: readyFont };
    const context = canvasRef.current?.getContext("2d");
    if (scrub && context) drawScrubFrame(context, scrub.frame);
    else draw(true);
  }, [
    scene,
    scrub,
    hasPhotos,
    coverId,
    layoutKey,
    isPlaying,
    readyFont,
    version,
    draw,
  ]);

  useEffect(() => {
    if (!isPlaying || isSuspended || isScrubbing) return;

    let lastTime = performance.now();
    let animationId = 0;
    const tick = (time: number) => {
      elapsedRef.current += Math.max(0, time - lastTime);
      lastTime = time;
      draw(false);
      animationId = requestAnimationFrame(tick);
    };
    animationId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(animationId);
  }, [isPlaying, isSuspended, isScrubbing, draw]);

  return {
    canvasRef,
    isPlaying,
    togglePlayback: () => setIsPlaying((current) => !current),
  };
};
