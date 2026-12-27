import type { Area } from "../render/geometria";

export interface PaintedText {
  text: string;
  left: number;
  right: number;
  baseline: number;
  fontSize: number;
}

const GLYPH_WIDTH = 0.6;
const ASCENT = 0.72;
const DESCENT = 0.2;

export const measureGlyphs = (text: string) => [...text].length * GLYPH_WIDTH;

export const createContext = () => {
  const texts: PaintedText[] = [];
  const rects: Area[] = [];
  const state = { font: "", textAlign: "left" };
  const getFontSize = () => Number(/([\d.]+)px/.exec(state.font)?.[1] ?? 0);

  const methods = {
    measureText: (text: string) => {
      const size = getFontSize();
      const width = measureGlyphs(text) * size;
      return {
        width,
        actualBoundingBoxLeft: 0,
        actualBoundingBoxRight: width,
        actualBoundingBoxAscent: ASCENT * size,
        actualBoundingBoxDescent: DESCENT * size,
      };
    },
    fillText: (text: string, x: number, baseline: number) => {
      const fontSize = getFontSize();
      const width = measureGlyphs(text) * fontSize;
      const left = state.textAlign === "right" ? x - width : x;
      texts.push({ text, left, right: left + width, baseline, fontSize });
    },
    fillRect: (x: number, y: number, width: number, height: number) =>
      rects.push({ x, y, width, height }),
  };

  const context = new Proxy(state as Record<string, unknown>, {
    get: (target, key: string) =>
      key in methods
        ? methods[key as keyof typeof methods]
        : key in target
          ? target[key]
          : () => undefined,
    set: (target, key: string, value) => {
      target[key] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;

  return { context, texts, rects, ascent: ASCENT, descent: DESCENT };
};
