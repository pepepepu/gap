import { describe, expect, it } from "vitest";
import { getMarkColor } from "../render/rastro/marcas";
import { useRastroStore } from "../store/useRastroStore";
import { theme } from "../styles/theme";
import { getContrast, getReadableColor } from "../utils/cor";
import { getModes } from "./modos";
import { MARK_COLORS, TRACE_PAPER_COLORS } from "./opcoesRastro";
import { getSeason } from "./temporada";

const YELLOW = "#F5C400";

describe("cores dos modos", () => {
  it("dá amarelo ao Rastro e preserva as demais", () => {
    expect(getModes(getSeason()).map(({ id, color }) => [id, color])).toEqual([
      ["live", "#FF2A2A"],
      ["galeria", "#00B84C"],
      ["retrospectiva", "#1A5CFF"],
      ["rastro", YELLOW],
    ]);
  });

  it("abre o Rastro com marcas amarelas", () => {
    const state = useRastroStore.getState();
    expect(state.markColor).toBe(YELLOW);
    expect(getMarkColor(state, 1)).toBe(YELLOW);
    expect(getContrast(YELLOW, state.paperColor)).toBeGreaterThan(4.5);
  });

  it("oferece amarelo e ciano nas paletas, sem repetir", () => {
    [MARK_COLORS, TRACE_PAPER_COLORS].forEach((colors) => {
      const values = colors.map(({ value }) => value);
      expect(values).toContain(YELLOW);
      expect(values).toContain("#00AEEF");
      expect(new Set(values).size).toBe(values.length);
      expect(new Set(colors.map(({ name }) => name)).size).toBe(values.length);
    });
  });

  it("usa tinta escura sobre o amarelo", () => {
    expect(getReadableColor(YELLOW)).toBe(theme.colors.ink);
    expect(getContrast(YELLOW, theme.colors.ink)).toBeGreaterThan(4.5);
  });
});
