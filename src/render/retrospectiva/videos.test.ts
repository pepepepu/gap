import { describe, expect, it } from "vitest";
import {
  FIRST_SAMPLE,
  PAUSE_DURATION,
  SAMPLE_LENGTH,
  SAMPLE_LIMITS,
  type PhotoOrder,
  type RetrospectiveScene,
  type VideoDuration,
} from "../../constants/retrospectiva";
import { clampTrim } from "../../constants/clipe";
import { createScene } from "../../testes/cena";
import { getSampleTimes, getVideoFrame } from "./amostragem";
import { createImagePainter } from "./imagens";
import { getRunStart } from "./sequencia";
import {
  getCut,
  getFinalTime,
  getFrameKey,
  getSequence,
  getStep,
  getTimeline,
} from "./tempo";

const DURATIONS: VideoDuration[] = ["10", "15", "20"];
const ORDERS: PhotoOrder[] = ["sequencia", "aleatoria", "vaievolta"];
const AREA = { x: 0, y: 0, width: 300, height: 400 };

const getRuns = (sequence: number[]) =>
  sequence
    .map((image, step) => ({ image, step }))
    .filter(({ step }) => getRunStart(sequence, step) === step)
    .map(({ image, step }, index, runs) => ({
      image,
      steps: (runs[index + 1]?.step ?? sequence.length) - step,
    }));

const getPaintedFrame = (
  scene: RetrospectiveScene,
  image: number,
  timeMs: number,
  startMs?: number,
) => {
  let painted: unknown = null;
  const context = {
    save: () => undefined,
    restore: () => undefined,
    beginPath: () => undefined,
    rect: () => undefined,
    clip: () => undefined,
    drawImage: (source: unknown) => {
      painted = source;
    },
  } as unknown as CanvasRenderingContext2D;
  createImagePainter(context, scene, timeMs)(image, AREA, startMs);
  return painted;
};

const createDrawableScene = () => {
  const scene = createScene(3, {}, [2]);
  scene.photos.forEach(({ source, frames }) =>
    [source, ...(frames ?? [])].forEach((canvas) =>
      Object.assign(canvas, { width: 720, height: 405 }),
    ),
  );
  return scene;
};

describe("amostragem", () => {
  it("usa só os primeiros 2,5 segundos a 10 quadros por segundo", () => {
    const times = getSampleTimes(clampTrim(40, FIRST_SAMPLE, SAMPLE_LIMITS));
    expect(times).toHaveLength(25);
    expect(times[0]).toBeCloseTo(0.05, 6);
    expect(times.at(-1)).toBeLessThan(SAMPLE_LENGTH);
  });

  it("aceita vídeos mais curtos que a amostra", () => {
    expect(getSampleTimes({ start: 0, length: 1 })).toHaveLength(10);
    expect(getSampleTimes({ start: 0, length: 0.04 })).toEqual([0.02]);
  });

  it("avança e repete os quadros pelo tempo", () => {
    expect(
      [0, 99, 100, 2400, 2500].map((time) => getVideoFrame(time, 25)),
    ).toEqual([0, 0, 1, 24, 0]);
  });
});

describe("desenho do vídeo", () => {
  it("escolhe o quadro pelo tempo e repete o resultado", () => {
    const scene = createDrawableScene();
    const frames = scene.photos[1].frames ?? [];
    expect(getPaintedFrame(scene, 1, 1000)).toBe(frames[10]);
    expect(getPaintedFrame(scene, 1, 1000)).toBe(frames[10]);
    expect(getPaintedFrame(scene, 1, 1000, 700)).toBe(frames[3]);
  });

  it("mantém a foto parada", () => {
    const scene = createDrawableScene();
    const { source } = scene.photos[0];
    expect(getPaintedFrame(scene, 0, 0)).toBe(source);
    expect(getPaintedFrame(scene, 0, 1900)).toBe(source);
  });
});

describe("vídeos no vão único", () => {
  it.each(ORDERS)("mostra tudo e fecha na capa em ordem %s", (order) => {
    DURATIONS.forEach((duration) =>
      [4, 12, 30, 60].forEach((count) =>
        [1, 2, count].forEach((coverId) => {
          const scene = createScene(
            count,
            { duration, order, coverId },
            [2, 4],
          );
          const sequence = getSequence(scene);
          const { steps, stepDuration } = getTimeline(scene);
          expect(sequence).toHaveLength(steps);
          expect(new Set(sequence).size).toBe(count);
          expect(sequence.at(-1)).toBe(coverId - 1);
          expect(
            steps * stepDuration + PAUSE_DURATION[scene.coverPause],
          ).toBeCloseTo(Number(duration) * 1000, 6);
        }),
      ),
    );
  });

  it.each(ORDERS)("dá cerca de 1 segundo a cada vídeo em ordem %s", (order) => {
    DURATIONS.forEach((duration) =>
      [2, 4, 8, 20].forEach((count) => {
        const scene = createScene(count, { duration, order }, [1, 2]);
        const { stepDuration } = getTimeline(scene);
        getRuns(getSequence(scene))
          .filter(({ image }) => image < 2)
          .forEach(({ steps }) =>
            expect(steps * stepDuration).toBeGreaterThanOrEqual(900),
          );
      }),
    );
  });

  it("aceita lotes só com vídeos e com um único vídeo", () => {
    const videos = [1, 2, 3, 4, 5, 6, 7, 8];
    const full = createScene(8, { duration: "10" }, videos);
    expect(new Set(getSequence(full)).size).toBe(8);
    getRuns(getSequence(full)).forEach(({ steps }) =>
      expect(steps * getTimeline(full).stepDuration).toBeGreaterThan(900),
    );
    expect(new Set(getSequence(createScene(1, {}, [1])))).toEqual(new Set([0]));
  });

  it("não muda o ritmo de um lote só com fotos", () => {
    const { steps } = getTimeline(createScene(12));
    expect(steps).toBe(71);
    expect(getRuns(getSequence(createScene(12)))).toHaveLength(71);
  });

  it("segura a cor do corte enquanto o vídeo roda", () => {
    const scene = createScene(6, {}, [3]);
    const sequence = getSequence(scene);
    const step = sequence.indexOf(2, 1) + 2;
    expect(getCut(scene, sequence, step)).toBe(getRunStart(sequence, step));
    expect(getCut(scene, sequence, sequence.indexOf(0))).toBe(
      sequence.indexOf(0),
    );
  });
});

describe("redesenho", () => {
  it("acompanha o vídeo durante a pausa da capa", () => {
    const scene = createScene(4, { coverId: 2, coverPause: "longa" }, [2]);
    const start = getFinalTime(scene);
    const keys = Array.from({ length: 10 }, (_, index) =>
      getFrameKey(scene, start + index * 100),
    );
    expect(new Set(keys).size).toBe(10);
    expect(getStep(scene, start)).toBe(getStep(scene, start + 900));
  });

  it("acompanha os quadros nos múltiplos vãos", () => {
    (["6", "9", "12"] as const).forEach((gridSize) =>
      (["cascata", "pulso"] as const).forEach((choreography) => {
        const scene = createScene(
          8,
          { model: "grid", gridSize, choreography },
          [2],
        );
        const time = 14000;
        expect(getFrameKey(scene, time)).not.toBe(
          getFrameKey(scene, time + 100),
        );
        expect(getFrameKey(scene, time)).toBe(getFrameKey(scene, time + 15000));
      }),
    );
  });

  it("não redesenha fotos paradas", () => {
    const scene = createScene(4, { coverPause: "longa" });
    const start = getFinalTime(scene);
    expect(getFrameKey(scene, start)).toBe(getFrameKey(scene, start + 1000));
  });
});
