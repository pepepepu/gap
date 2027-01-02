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
  type RetrospectivePhoto,
  type RetrospectiveScene,
} from "../constants/retrospectiva";
import type { Area } from "../render/geometria";
import { subscribeToFrames } from "../render/quadro";
import { drawFocusedPhoto, drawRetrospective } from "../render/retrospectiva";
import { getVideoFrame } from "../render/retrospectiva/amostragem";
import { getFinalTime, getFrameKey } from "../render/retrospectiva/tempo";
import {
  selectFocusedPhoto,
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
    calendarMonth,
    calendarRhythm,
  } = scene;
  const { readyFont, version } = useFontes(
    font,
    `${leftText}${rightText}${getCaption(scene)}`,
  );
  const focus = useRetrospectivaStore(selectFocusedPhoto);
  const focusId = focus?.id ?? null;
  const focusFrames = focus?.frames ?? null;
  const [isScenePlaying, setIsScenePlaying] = useState(
    () => !prefersReducedMotion(),
  );
  const [focusChoice, setFocusChoice] = useState<{
    id: number;
    isPlaying: boolean;
  } | null>(null);
  const isFocusPlaying =
    focusFrames !== null &&
    (focusChoice?.id === focusId
      ? focusChoice.isPlaying
      : !prefersReducedMotion());
  const isPlaying = focus ? isFocusPlaying : isScenePlaying;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<RetrospectiveScene | null>(null);
  const focusRef = useRef<RetrospectivePhoto | null>(null);
  const focusElapsedRef = useRef(0);
  const gapRef = useRef<Area | null>(null);
  const elapsedRef = useRef(0);
  const frameRef = useRef("");
  const isScrubbing = scrub !== null;
  const hasPhotos = photos.length > 0;
  const layoutKey = [
    model,
    choreography,
    calendarMonth,
    calendarRhythm,
    duration,
    pace,
    coverPause,
  ].join();
  const previousRef = useRef({ hasPhotos, coverId, layoutKey });

  const draw = useCallback((isForced: boolean) => {
    const context = canvasRef.current?.getContext("2d");
    const currentScene = sceneRef.current;
    if (!context || !currentScene) return;

    const currentFocus = focusRef.current;
    if (currentFocus) {
      const time = focusElapsedRef.current;
      const { id, frames } = currentFocus;
      const key = `foco-${id}-${frames ? getVideoFrame(time, frames.length) : 0}`;
      if (!isForced && key === frameRef.current) return;
      frameRef.current = key;
      gapRef.current = drawFocusedPhoto(
        context,
        currentScene,
        currentFocus,
        time,
      );
      return;
    }

    gapRef.current = null;
    const frame = getFrameKey(currentScene, elapsedRef.current);
    if (!isForced && frame === frameRef.current) return;
    frameRef.current = frame;
    drawRetrospective(context, currentScene, elapsedRef.current);
  }, []);

  useLayoutEffect(() => {
    focusElapsedRef.current = 0;
  }, [focusId, focusFrames]);

  useLayoutEffect(() => {
    const previous = previousRef.current;
    const hasRestarted =
      previous.hasPhotos !== hasPhotos || previous.layoutKey !== layoutKey;
    const hasNewCover = coverId !== null && previous.coverId !== coverId;
    if (hasNewCover || (hasRestarted && !isScenePlaying)) {
      elapsedRef.current = getFinalTime(scene);
    } else if (hasRestarted) {
      elapsedRef.current = 0;
    }
    previousRef.current = { hasPhotos, coverId, layoutKey };

    if (!readyFont) return;
    sceneRef.current = {
      ...scene,
      font: readyFont,
      ...(scrub && { grain: 0 }),
    };
    focusRef.current =
      focus && scrub ? { ...focus, source: scrub.frame, frames: null } : focus;
    draw(true);
    const gap = gapRef.current;
    if (gap) {
      useRetrospectivaStore.getState().setFocusRatio(gap.width / gap.height);
    }
  }, [
    scene,
    scrub,
    focus,
    hasPhotos,
    coverId,
    layoutKey,
    isScenePlaying,
    readyFont,
    version,
    draw,
  ]);

  useEffect(
    () =>
      scrub ? subscribeToFrames(scrub.frame, () => draw(true)) : undefined,
    [scrub, draw],
  );

  useEffect(() => {
    if (!isPlaying || isSuspended || isScrubbing) return;

    let lastTime = performance.now();
    let animationId = 0;
    const tick = (time: number) => {
      const clock = focusId === null ? elapsedRef : focusElapsedRef;
      clock.current += Math.max(0, time - lastTime);
      lastTime = time;
      draw(false);
      animationId = requestAnimationFrame(tick);
    };
    animationId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(animationId);
  }, [isPlaying, isSuspended, isScrubbing, focusId, draw]);

  return {
    canvasRef,
    gapRef,
    isPlaying,
    canPlay: focus === null || focusFrames !== null,
    togglePlayback: () => {
      if (focusId === null) setIsScenePlaying((current) => !current);
      else setFocusChoice({ id: focusId, isPlaying: !isFocusPlaying });
    },
  };
};
