import { describe, expect, it } from "vitest";
import { parseTrim } from "../utils/rascunho";
import { clampTrim, FULL_TRIM, isSameTrim } from "./clipe";

describe("trecho do vídeo", () => {
  it("usa o vídeo inteiro quando ele cabe no limite", () => {
    expect(clampTrim(8, FULL_TRIM)).toEqual({ start: 0, length: 8 });
    expect(clampTrim(15, FULL_TRIM)).toEqual({ start: 0, length: 15 });
  });

  it("corta vídeos longos nos primeiros 15 segundos", () => {
    expect(clampTrim(40, FULL_TRIM)).toEqual({ start: 0, length: 15 });
  });

  it("nunca passa do fim nem dos limites de duração", () => {
    [0.4, 1, 3.7, 15, 40, 600].forEach((duration) =>
      [-5, 0, 2, 39, 9999].forEach((start) =>
        [0, 0.5, 1, 7, 15, 90].forEach((length) => {
          const trim = clampTrim(duration, { start, length });
          expect(trim.start).toBeGreaterThanOrEqual(0);
          expect(trim.length).toBeLessThanOrEqual(15);
          expect(trim.length).toBeGreaterThanOrEqual(Math.min(1, duration));
          expect(trim.start + trim.length).toBeLessThanOrEqual(
            duration + 0.0001,
          );
        }),
      ),
    );
  });

  it("recua o início quando a duração cresce além do fim", () => {
    expect(clampTrim(40, { start: 38, length: 15 })).toEqual({
      start: 25,
      length: 15,
    });
  });

  it("compara trechos e valida o que veio do rascunho", () => {
    expect(isSameTrim(null, null)).toBe(true);
    expect(isSameTrim({ start: 1, length: 2 }, null)).toBe(false);
    expect(parseTrim({ start: 2, length: 5 })).toEqual({ start: 2, length: 5 });
    expect(parseTrim(undefined)).toBeNull();
    expect(parseTrim({ start: NaN, length: 5 })).toBeNull();
    expect(parseTrim({ start: -1, length: 5 })).toBeNull();
  });
});
