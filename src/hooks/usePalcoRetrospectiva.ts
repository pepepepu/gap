import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useShallow } from "zustand/react/shallow";
import type { RetrospectiveScene } from "../constants/retrospectiva";
import { drawRetrospective } from "../render/retrospectiva";
import { getBurstDuration, getFrameIndex } from "../render/retrospectiva/tempo";
import {
  selectScene,
  useRetrospectivaStore,
} from "../store/useRetrospectivaStore";
import { useFontes } from "./useFontes";

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const usePalcoRetrospectiva = () => {
  const scene = useRetrospectivaStore(useShallow(selectScene));
  const { font, leftText, rightText, photos, coverId } = scene;
  const { readyFont, version } = useFontes(font, `${leftText}${rightText}`);
  const [isPlaying, setIsPlaying] = useState(() => !prefersReducedMotion());

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<RetrospectiveScene | null>(null);
  const elapsedRef = useRef(0);
  const frameRef = useRef(-1);
  const hasPhotos = photos.length > 0;
  const previousRef = useRef({ hasPhotos, coverId });

  const draw = useCallback((isForced: boolean) => {
    const context = canvasRef.current?.getContext("2d");
    const currentScene = sceneRef.current;
    if (!context || !currentScene) return;

    const frame = getFrameIndex(currentScene, elapsedRef.current);
    if (!isForced && frame === frameRef.current) return;
    frameRef.current = frame;
    drawRetrospective(context, currentScene, elapsedRef.current);
  }, []);

  useLayoutEffect(() => {
    const previous = previousRef.current;
    if (previous.hasPhotos !== hasPhotos) {
      elapsedRef.current = 0;
    } else if (coverId !== null && previous.coverId !== coverId) {
      elapsedRef.current = getBurstDuration(scene);
    }
    previousRef.current = { hasPhotos, coverId };

    if (!readyFont) return;
    sceneRef.current = { ...scene, font: readyFont };
    draw(true);
  }, [scene, hasPhotos, coverId, readyFont, version, draw]);

  useEffect(() => {
    if (!isPlaying) return;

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
  }, [isPlaying, draw]);

  return {
    canvasRef,
    isPlaying,
    togglePlayback: () => setIsPlaying((current) => !current),
  };
};
