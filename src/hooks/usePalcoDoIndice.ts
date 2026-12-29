import { useLayoutEffect, useRef } from "react";
import { useShallow } from "zustand/react/shallow";
import type { Area } from "../render/geometria";
import { drawFocusedItem, drawIndex } from "../render/indice";
import { getIndexText } from "../render/indice/exportacao";
import {
  selectFocusedItem,
  selectIndexScene,
  useIndiceStore,
} from "../store/useIndiceStore";
import { useFontes } from "./useFontes";

export const usePalcoDoIndice = () => {
  const scene = useIndiceStore(useShallow(selectIndexScene));
  const focus = useIndiceStore(selectFocusedItem);
  const { readyFont, version } = useFontes(scene.font, getIndexText(scene));
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gapRef = useRef<Area | null>(null);

  useLayoutEffect(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context || !readyFont) return;
    const readyScene = { ...scene, font: readyFont };
    if (focus) {
      const index = scene.items.indexOf(focus);
      gapRef.current = drawFocusedItem(context, readyScene, index);
    } else {
      gapRef.current = null;
      drawIndex(context, readyScene);
    }
  }, [scene, focus, readyFont, version]);

  return { canvasRef, gapRef, focus, format: scene.format };
};
