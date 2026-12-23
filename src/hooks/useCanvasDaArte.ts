import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useShallow } from "zustand/react/shallow";
import type { Composition } from "../constants/composicao";
import { drawComposition, type ImageSource } from "../render/desenho";
import { getGeometry, mixGeometry, type Geometry } from "../render/geometria";
import { selectComposition, useLacunaStore } from "../store/useLacunaStore";
import { useFontes } from "./useFontes";

const TRANSITION_DURATION = 0.6;

interface Scene {
  composition: Composition;
  source: ImageSource | null;
  isReady: boolean;
}

const drawScene = (
  canvas: HTMLCanvasElement | null,
  container: HTMLElement | null,
  scene: Scene | null,
  geometry: Geometry,
) => {
  const context = canvas?.getContext("2d");
  if (!canvas || !context || !container || !scene?.isReady) return;

  const scale = Math.min(
    container.clientWidth / geometry.width,
    container.clientHeight / geometry.height,
  );
  if (scale <= 0) return;

  const width = geometry.width * scale;
  const height = geometry.height * scale;
  const pixelWidth = Math.round(width * window.devicePixelRatio);
  const pixelHeight = Math.round(height * window.devicePixelRatio);

  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
  }

  context.setTransform(
    pixelWidth / geometry.width,
    0,
    0,
    pixelHeight / geometry.height,
    0,
    0,
  );
  drawComposition(context, scene.composition, geometry, scene.source);
};

export const useCanvasDaArte = () => {
  const composition = useLacunaStore(useShallow(selectComposition));
  const source = useLacunaStore((state) => state.previewSource);
  const { text, format, orientation, order } = composition;
  const fontVersion = useFontes(text);

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const geometryRef = useRef(getGeometry(format, orientation, order));

  useEffect(() => {
    sceneRef.current = { composition, source, isReady: fontVersion > 0 };
    drawScene(
      canvasRef.current,
      containerRef.current,
      sceneRef.current,
      geometryRef.current,
    );
  }, [composition, source, fontVersion]);

  useEffect(() => {
    const from = geometryRef.current;
    const to = getGeometry(format, orientation, order);
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const state = { progress: 0 };

    const tween = gsap.to(state, {
      progress: 1,
      duration: reduceMotion ? 0 : TRANSITION_DURATION,
      ease: "power4.out",
      onUpdate: () => {
        geometryRef.current = mixGeometry(from, to, state.progress);
        drawScene(
          canvasRef.current,
          containerRef.current,
          sceneRef.current,
          geometryRef.current,
        );
      },
    });

    return () => {
      tween.kill();
    };
  }, [format, orientation, order]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(() =>
      drawScene(
        canvasRef.current,
        container,
        sceneRef.current,
        geometryRef.current,
      ),
    );
    observer.observe(container);

    return () => observer.disconnect();
  }, []);

  return { containerRef, canvasRef, text };
};
