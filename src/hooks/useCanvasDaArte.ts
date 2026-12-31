import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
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
import { createExample } from "../render/exemplo";
import { subscribeToFrames } from "../render/quadro";
import { getGeometry, mixGeometry, type Geometry } from "../render/geometria";
import {
  selectComposition,
  selectIsRecording,
  selectIsWaitingMedia,
  selectShowsExample,
  selectSource,
  useLacunaStore,
} from "../store/useLacunaStore";
import { useFontes } from "./useFontes";
import { useGestosDoCanvas } from "./useGestosDoCanvas";

const TRANSITION_DURATION = 0.6;
const SCRUB_LOOK = { print: "nenhum", grain: 0 } as const;

interface Scene {
  composition: Composition;
  source: ImageSource | null;
  activeCutout: number | null;
  isReady: boolean;
  isMoving: boolean;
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
  const { activeCutout, composition, isMoving } = scene;
  const source = scene.source?.width ? scene.source : null;
  layer.isReduced = isMoving;
  const fontSize = drawComposition(
    context,
    composition,
    geometry,
    source,
    layer,
  );
  const { appliedTextSize, setAppliedTextSize } = useLacunaStore.getState();
  if (appliedTextSize !== Math.round(fontSize)) {
    setAppliedTextSize(Math.round(fontSize));
  }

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

export const useCanvasDaArte = (isPlaying: boolean) => {
  const composition = useLacunaStore(useShallow(selectComposition));
  const photo = useLacunaStore(selectSource);
  const showsExample = useLacunaStore(selectShowsExample);
  const isWaitingMedia = useLacunaStore(selectIsWaitingMedia);
  const isLive = useLacunaStore(
    (state) => state.liveMode === "live" || selectIsRecording(state),
  );
  const isScrubbing = useLacunaStore((state) => state.isScrubbing);
  const isMoving = isLive || isPlaying || isScrubbing;
  const { text, font, format, orientation, order } = composition;
  const { readyFont, version } = useFontes(font, text);
  const example = useMemo(
    () =>
      showsExample
        ? createExample(getGeometry(format, orientation, order).image)
        : null,
    [showsExample, format, orientation, order],
  );
  const source = photo ?? example;

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const layerRef = useRef<PhotoLayer | null>(null);
  const geometryRef = useRef(getGeometry(format, orientation, order));
  const { isEnabled, activeCutout, cursor, handlers } = useGestosDoCanvas(
    canvasRef,
    geometryRef,
  );

  const draw = useCallback(() => {
    layerRef.current ??= createPhotoLayer();
    drawScene(
      canvasRef.current,
      containerRef.current,
      sceneRef.current,
      geometryRef.current,
      layerRef.current,
    );
  }, []);

  useLayoutEffect(() => {
    if (!source && layerRef.current) releasePhotoLayer(layerRef.current);
    sceneRef.current = {
      composition: {
        ...composition,
        font: readyFont ?? font,
        ...(isScrubbing && SCRUB_LOOK),
      },
      source,
      activeCutout,
      isReady: readyFont !== null && !isWaitingMedia,
      isMoving,
    };
    draw();
  }, [
    composition,
    source,
    activeCutout,
    font,
    readyFont,
    version,
    isMoving,
    isScrubbing,
    isWaitingMedia,
    draw,
  ]);

  useEffect(
    () => (source ? subscribeToFrames(source, draw) : undefined),
    [source, draw],
  );

  useEffect(() => {
    const from = geometryRef.current;
    const to = getGeometry(format, orientation, order);
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const { screen, liveMode } = useLacunaStore.getState();
    const isCapturing = screen === "live" && liveMode !== "captured";
    const state = { progress: 0 };

    const tween = gsap.to(state, {
      progress: 1,
      duration: reduceMotion || isCapturing ? 0 : TRANSITION_DURATION,
      ease: "power4.out",
      onUpdate: () => {
        geometryRef.current = mixGeometry(from, to, state.progress);
        draw();
      },
    });

    return () => {
      tween.kill();
    };
  }, [format, orientation, order, draw]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(draw);
    observer.observe(container);

    return () => observer.disconnect();
  }, [draw]);

  return {
    containerRef,
    canvasRef,
    text,
    showsExample,
    isEnabled,
    cursor,
    handlers,
  };
};
