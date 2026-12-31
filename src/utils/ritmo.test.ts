import { describe, expect, it } from "vitest";
import { getFrameTimestamp } from "./codificacao";
import { getPreviewSize } from "./previa";
import { createFrameClock } from "./quadros";

const createTimes = (rate: number, jitter: number) =>
  Array.from(
    { length: Math.ceil(rate * 16) },
    (_, index) => index / rate + Math.sin(index * 2.3) * jitter + jitter,
  );

const pickFrames = (times: number[], startTime: number, count: number) => {
  const read = (time: number) =>
    times.reduce((last, value, index) => (value <= time ? index : last), 0);
  const first = read(startTime);
  const getTime = createFrameClock(startTime, times[first], times);
  return Array.from({ length: count }, (_, index) =>
    read(getTime(startTime + getFrameTimestamp(index) / 1e6) + 0.001),
  );
};

const getSteps = (frames: number[]) =>
  new Set(frames.slice(1).map((frame, index) => frame - frames[index]));

describe("ritmo dos quadros exportados", () => {
  it("não repete nem pula quadros com tempos irregulares de celular", () => {
    const times = createTimes(29.97, 0.005);
    [0, 0.3, 1.016, 0.4837].forEach((start) =>
      expect([...getSteps(pickFrames(times, start, 420))]).toEqual([1]),
    );
  });

  it("avança dois quadros por vez em vídeos de 60 por segundo", () => {
    const times = createTimes(60, 0.001);
    expect([...getSteps(pickFrames(times, 0.21, 400))]).toEqual([2]);
  });
});

describe("vídeos com lacunas na origem", () => {
  it("volta ao tempo real quando faltam quadros", () => {
    const times = createTimes(30, 0).filter(
      (_, index) => index < 60 || index > 75,
    );
    const frames = pickFrames(times, 0, 300);
    frames.slice(90).forEach((frame, index) => {
      const delay = Math.abs(times[frame] - (index + 90) / 30);
      expect(delay).toBeLessThan(1 / 30);
    });
  });
});

describe("tamanho da prévia", () => {
  const page = { width: 1080, height: 1920 };

  it("acompanha a tela com densidade máxima de 2", () => {
    const container = { width: 366, height: 445 };
    const size = getPreviewSize(page, container, 3);
    expect(size.height).toBe(445);
    expect(size.pixelHeight).toBe(890);
    expect(size.pixelWidth).toBe(501);
  });

  it("nunca passa do tamanho exportado", () => {
    const size = getPreviewSize(page, { width: 3000, height: 3000 }, 2);
    expect(size).toEqual({
      width: 1080,
      height: 1920,
      pixelWidth: 1080,
      pixelHeight: 1920,
    });
  });
});
