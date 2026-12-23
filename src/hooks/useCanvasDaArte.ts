import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { useShallow } from "zustand/react/shallow";
import type { Composition } from "../constants/composicao";
import { drawComposition, type ImageSource } from "../render/desenho";
import { drawHighlight } from "../render/destaque";
import {
  createPhotoLayer,
  releasePhotoLayer,
  type PhotoLayer,
} from "../render/impressao";
import { getGeometry, mixGeometry, type Geometry } from "../render/geometria";
import { selectComposition, useLacunaStore } from "../store/useLacunaStore";
import { useFontes } from "./useFontes";
import { useGestosDoCanvas } from "./useGestosDoCanvas";

const TRANSITION_DURATION = 0.6;

interface Scene {
  composition: Composition;
  source: ImageSource | null;
  activeCutout: number | null;
  isReady: boolean;
}

const drawScene = (
  canvas: HTMLCanvasElement | null,
  container: HTMLElement | null,
  scene: Scene | null,
  geometry: Geometry,
  layer: PhotoLayer,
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
  const fontSize = drawComposition(
    context,
    scene.composition,
    geometry,
    scene.source,
    layer,
  );
  const { appliedTextSize, setAppliedTextSize } = useLacunaStore.getState();
  if (appliedTextSize !== Math.round(fontSize)) {
    setAppliedTextSize(Math.round(fontSize));
  }

  const { activeCutout, composition, source } = scene;
  if (source && activeCutout !== null && activeCutout < composition.quantity) {
    drawHighlight(
      context,
      composition,
      geometry.image,
      activeCutout,
      1 / scale,
    );
  }
};

export const useCanvasDaArte = () => {
  const composition = useLacunaStore(useShallow(selectComposition));
  const source = useLacunaStore((state) => state.previewSource);
  const { text, font, format, orientation, order } = composition;
  const { readyFont, version } = useFontes(font, text);

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const layerRef = useRef<PhotoLayer | null>(null);
  const geometryRef = useRef(getGeometry(format, orientation, order));
  const { isEnabled, activeCutout, cursor, handlers } = useGestosDoCanvas(
    canvasRef,
    geometryRef,
  );

  const getLayer = useCallback(() => {
    layerRef.current ??= createPhotoLayer();
    return layerRef.current;
  }, []);

  useLayoutEffect(() => {
    if (!source) releasePhotoLayer(getLayer());
    sceneRef.current = {
      composition: { ...composition, font: readyFont ?? font },
      source,
      activeCutout,
      isReady: readyFont !== null,
    };
    drawScene(
      canvasRef.current,
      containerRef.current,
      sceneRef.current,
      geometryRef.current,
      getLayer(),
    );
  }, [composition, source, activeCutout, font, readyFont, version, getLayer]);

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
          getLayer(),
        );
      },
    });

    return () => {
      tween.kill();
    };
  }, [format, orientation, order, getLayer]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(() =>
      drawScene(
        canvasRef.current,
        container,
        sceneRef.current,
        geometryRef.current,
        getLayer(),
      ),
    );
    observer.observe(container);

    return () => observer.disconnect();
  }, [getLayer]);

  return { containerRef, canvasRef, text, isEnabled, cursor, handlers };
};
