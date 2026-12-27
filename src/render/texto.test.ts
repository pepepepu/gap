import { describe, expect, it } from "vitest";
import {
  MAX_TEXT_LENGTH,
  type Composition,
  type Finish,
  type Format,
  type TextAlign,
} from "../constants/composicao";
import { measureGlyphs } from "../testes/contexto";
import { createComposition } from "../utils/composicao";
import { getGeometry } from "./geometria";
import { layoutText } from "./texto";

const FORMATS: Format[] = ["1x1", "9:16", "16:9"];
const FINISHES: Finish[] = ["limpo", "tracejado", "adesivo"];
const ALIGNS: TextAlign[] = ["left", "center", "right"];
const TEXTS = [
  "",
  "preencha o espaço que ficou vazio na página",
  "a ".repeat(MAX_TEXT_LENGTH / 2).trim(),
  "W".repeat(MAX_TEXT_LENGTH),
];

const expectInside = (composition: Composition) => {
  (["vertical", "horizontal"] as const).forEach((orientation) => {
    const { text: area } = getGeometry(
      composition.format,
      orientation,
      "image-first",
    );
    const layout = layoutText(composition, true, area, measureGlyphs);
    const { fontSize, cutoutSize, texts, cutouts } = layout;
    const isInside = (
      left: number,
      top: number,
      right: number,
      bottom: number,
    ) =>
      left >= area.x - 0.001 &&
      top >= area.y - 0.001 &&
      right <= area.x + area.width + 0.001 &&
      bottom <= area.y + area.height + 0.001;

    expect(fontSize).toBeLessThanOrEqual(composition.textSize);
    texts.forEach(({ text, x, centerY }) =>
      expect(
        isInside(
          x,
          centerY - fontSize / 2,
          x + measureGlyphs(text) * fontSize,
          centerY + fontSize / 2,
        ),
      ).toBe(true),
    );
    cutouts.forEach(({ x, y }) =>
      expect(isInside(x, y, x + cutoutSize, y + cutoutSize)).toBe(true),
    );
  });
};

describe.each(FORMATS)("texto da composição em %s", (format) => {
  it.each(TEXTS)("não vaza da página com “%s”", (text) => {
    ALIGNS.forEach((align) =>
      FINISHES.forEach((finish) =>
        [12, 32, 120].forEach((textSize) =>
          [10, 40, 200].forEach((size) =>
            expectInside({
              ...createComposition(),
              format,
              text,
              align,
              finish,
              textSize,
              size,
              quantity: 12,
            }),
          ),
        ),
      ),
    );
  });
});
