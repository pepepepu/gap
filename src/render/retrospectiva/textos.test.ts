import { describe, expect, it } from "vitest";
import {
  MAX_SIDE_TEXT,
  STORY_MARGINS,
  VIDEO_SIZE,
  type GapRatio,
  type GapSymbol,
} from "../../constants/retrospectiva";
import { createScene } from "../../testes/cena";
import { createContext } from "../../testes/contexto";
import type { Area } from "../geometria";
import type { ModelFrame } from "./modelo";
import { drawJustifiedText } from "./textoJustificado";
import { drawSingleGap } from "./vaoUnico";

const RATIOS: GapRatio[] = ["compacto", "quadrado", "retrato"];
const SYMBOLS: GapSymbol[] = ["[]", "{}", "**", "()", "//", "nenhum"];
const TEXTS = [
  ["20", "26"],
  ["photo", "dump"],
  ["", ""],
  ["W".repeat(MAX_SIDE_TEXT), "W".repeat(MAX_SIDE_TEXT)],
  ["um ano inteiro em fotos aqui", "e"],
];
const LIMITS = {
  left: STORY_MARGINS.side,
  right: VIDEO_SIZE.width - STORY_MARGINS.side,
  top: STORY_MARGINS.top,
  bottom: VIDEO_SIZE.height - STORY_MARGINS.bottom,
};

describe.each(RATIOS)("vão único em proporção %s", (gapRatio) => {
  it.each(SYMBOLS)("mantém textos e foto na área segura com %s", (symbol) => {
    TEXTS.forEach(([leftText, rightText]) => {
      const scene = createScene(3, { gapRatio, symbol, leftText, rightText });
      const { context, texts } = createContext();
      const images: Area[] = [];
      const frame: ModelFrame = {
        scene,
        sequence: [0, 1, 2],
        step: 0,
        steps: 3,
        cut: 0,
        stepDuration: 190,
        paper: "#F2F2EC",
        textColor: "#141416",
        plate: null,
        paintImage: (_, area) => {
          images.push(area);
        },
        getColor: () => "#141416",
      };
      drawSingleGap(context, frame);

      expect(images).toHaveLength(1);
      const [image] = images;
      expect(image.x).toBeGreaterThanOrEqual(LIMITS.left);
      expect(image.x + image.width).toBeLessThanOrEqual(LIMITS.right);
      expect(image.y).toBeGreaterThanOrEqual(LIMITS.top);
      expect(image.y + image.height).toBeLessThanOrEqual(LIMITS.bottom);

      texts.forEach(({ left, right, baseline, fontSize }) => {
        expect(left).toBeGreaterThanOrEqual(LIMITS.left - 0.001);
        expect(right).toBeLessThanOrEqual(LIMITS.right + 0.001);
        expect(baseline - fontSize).toBeGreaterThanOrEqual(LIMITS.top);
        expect(baseline).toBeLessThanOrEqual(LIMITS.bottom);
        expect(right <= image.x || left >= image.x + image.width).toBe(true);
      });
    });
  });
});

it.each([
  "20 26",
  "photo dump",
  "retrospectiva",
  "um ano inteiro em fotos aqui e mais",
  "W".repeat(MAX_SIDE_TEXT * 2),
])("justifica “%s” sem passar da faixa", (text) => {
  const area: Area = { x: 64, y: 250, width: 952, height: 198 };
  const { context, texts, ascent, descent } = createContext();
  drawJustifiedText(context, text, "mono", area);

  expect(texts.length).toBeGreaterThan(0);
  expect(Math.min(...texts.map(({ left }) => left))).toBeCloseTo(area.x, 3);
  expect(Math.max(...texts.map(({ right }) => right))).toBeCloseTo(
    area.x + area.width,
    3,
  );
  texts.forEach(({ baseline, fontSize }) => {
    expect(baseline - ascent * fontSize).toBeGreaterThanOrEqual(area.y - 0.001);
    expect(baseline + descent * fontSize).toBeLessThanOrEqual(
      area.y + area.height + 0.001,
    );
  });
});
