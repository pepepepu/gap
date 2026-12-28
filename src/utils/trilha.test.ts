import { describe, expect, it } from "vitest";
import type { Trim } from "../constants/clipe";
import { getThumbnailTimes, THUMBNAIL_COUNT } from "./miniaturas";
import { formatClock, formatTimer } from "./tempo";
import {
  findTrimTarget,
  getTargetTime,
  moveEnd,
  moveStart,
  moveTrim,
  moveWindow,
  type TrimTarget,
} from "./trilha";

const expectTrim = (trim: Trim, start: number, length: number) => {
  expect(trim.start).toBeCloseTo(start, 6);
  expect(trim.length).toBeCloseTo(length, 6);
};

describe("alça de início", () => {
  it("muda o início e mantém o fim", () => {
    expectTrim(moveStart(40, { start: 10, length: 10 }, 12), 12, 8);
    expectTrim(moveStart(40, { start: 10, length: 10 }, 7), 7, 13);
  });

  it("empurra o fim ao passar de 15 segundos", () => {
    expectTrim(moveStart(40, { start: 20, length: 10 }, 5), 5, 15);
  });

  it("para a 1 segundo do fim", () => {
    expectTrim(moveStart(40, { start: 10, length: 10 }, 35), 19, 1);
  });
});

describe("alça de fim", () => {
  it("muda o fim e mantém o início", () => {
    expectTrim(moveEnd(40, { start: 10, length: 10 }, 16), 10, 6);
    expectTrim(moveEnd(40, { start: 10, length: 10 }, 25), 10, 15);
  });

  it("empurra o início ao passar de 15 segundos", () => {
    expectTrim(moveEnd(40, { start: 5, length: 10 }, 33), 18, 15);
  });

  it("para a 1 segundo do início e no fim do vídeo", () => {
    expectTrim(moveEnd(40, { start: 10, length: 10 }, 2), 10, 1);
    expectTrim(moveEnd(8, { start: 2, length: 3 }, 50), 2, 6);
  });
});

describe("janela", () => {
  it("desliza sem mudar a duração", () => {
    expectTrim(moveWindow(40, { start: 5, length: 12 }, 20), 20, 12);
    expectTrim(moveWindow(40, { start: 5, length: 12 }, -9), 0, 12);
    expectTrim(moveWindow(40, { start: 5, length: 12 }, 90), 28, 12);
  });
});

it("nunca sai de 1 a 15 segundos nem do vídeo", () => {
  const targets: TrimTarget[] = ["inicio", "fim", "janela"];
  [1.4, 8, 15, 40, 600].forEach((duration) => {
    let trim: Trim = { start: 0, length: Math.min(15, duration) };
    for (let step = 0; step < 600; step += 1) {
      const time = ((step * 7919) % 1000) / 1000;
      trim = moveTrim(
        targets[step % 3],
        duration,
        trim,
        time * duration * 1.4 - duration * 0.2,
      );
      expect(trim.length).toBeGreaterThanOrEqual(1 - 1e-6);
      expect(trim.length).toBeLessThanOrEqual(15 + 1e-6);
      expect(trim.start).toBeGreaterThanOrEqual(0);
      expect(trim.start + trim.length).toBeLessThanOrEqual(duration + 1e-6);
    }
  });
});

it("mantém inteiro um vídeo com menos de 1 segundo", () => {
  const trim = { start: 0, length: 0.6 };
  expectTrim(moveStart(0.6, trim, 0.4), 0, 0.6);
  expectTrim(moveEnd(0.6, trim, 0.1), 0, 0.6);
});

describe("alvo do toque", () => {
  const trim = { start: 10, length: 20 };

  it("separa as alças, a janela e a área de fora", () => {
    expect(findTrimTarget(95, 400, 40, trim)).toBe("inicio");
    expect(findTrimTarget(75, 400, 40, trim)).toBe("inicio");
    expect(findTrimTarget(200, 400, 40, trim)).toBe("janela");
    expect(findTrimTarget(310, 400, 40, trim)).toBe("fim");
    expect(findTrimTarget(20, 400, 40, trim)).toBeNull();
    expect(findTrimTarget(390, 400, 40, trim)).toBeNull();
  });

  it("mantém as três áreas em um trecho estreito", () => {
    const narrow = { start: 20, length: 1 };
    expect(findTrimTarget(144, 288, 40, narrow)).toBe("inicio");
    expect(findTrimTarget(147.6, 288, 40, narrow)).toBe("janela");
    expect(findTrimTarget(151, 288, 40, narrow)).toBe("fim");
    expect(findTrimTarget(170, 288, 40, narrow)).toBe("fim");
    expect(findTrimTarget(120, 288, 40, narrow)).toBe("inicio");
  });

  it("informa o tempo de cada alvo", () => {
    expect(getTargetTime("inicio", trim)).toBe(10);
    expect(getTargetTime("janela", trim)).toBe(10);
    expect(getTargetTime("fim", trim)).toBe(30);
  });
});

it("distribui as miniaturas pelo vídeo inteiro", () => {
  const times = getThumbnailTimes(18);
  expect(times).toHaveLength(THUMBNAIL_COUNT);
  expect(times[0]).toBe(1);
  expect(times.at(-1)).toBe(17);
  expect(times[4]).toBe(9);
});

it("formata os tempos da trilha e da gravação", () => {
  expect(formatClock(5)).toBe("0:05.0");
  expect(formatClock(59.96)).toBe("1:00.0");
  expect(formatClock(80.25)).toBe("1:20.3");
  expect(formatTimer(4900)).toBe("00:04");
  expect(formatTimer(15000)).toBe("00:15");
});
