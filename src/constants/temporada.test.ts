import { describe, expect, it } from "vitest";
import { getModes } from "./modos";
import { getCaption } from "./retrospectiva";
import { DUMP_SEASON, getSeason, getTimeUntilDump } from "./temporada";

const LAST_MOMENT = new Date(2026, 11, 31, 23, 59, 59, 999);
const TURN = new Date(2027, 0, 1, 0, 0, 0);

describe("virada do ano", () => {
  it("mantém a Retrospectiva até o fim de 31/12/2026", () => {
    const season = getSeason(LAST_MOMENT);
    const mode = getModes(season)[2];
    expect(mode).toMatchObject({
      id: "retrospectiva",
      name: "Retrospectiva",
      detail: "2026",
    });
    expect(season.exitTitle).toBe("Sair da Retrospectiva?");
    expect(getCaption({ captionName: "" }, LAST_MOMENT)).toBe("gap[] · 2026");
  });

  it("troca para Dump no primeiro instante de 01/01/2027", () => {
    const season = getSeason(TURN);
    const mode = getModes(season)[2];
    expect(mode).toMatchObject({ id: "retrospectiva", name: "Dump" });
    expect(mode.detail).toBeUndefined();
    expect(season.exitTitle).toBe("Sair do Dump?");
    expect(getCaption({ captionName: "" }, TURN)).toBe("gap[] · Dump");
    expect(getCaption({ captionName: "pp" }, TURN)).toBe("pp[] · Dump");
  });

  it("não deixa menção à Retrospectiva nem a 2026 no Dump", () => {
    Object.values(DUMP_SEASON).forEach((text) =>
      expect(text).not.toMatch(/retrospectiva|2026/i),
    );
  });

  it("continua em Dump nos anos seguintes", () => {
    expect(getSeason(new Date(2031, 5, 10))).toBe(DUMP_SEASON);
  });

  it("calcula o tempo que falta para a virada", () => {
    expect(getTimeUntilDump(LAST_MOMENT)).toBe(1);
    expect(getTimeUntilDump(TURN)).toBe(0);
  });
});
