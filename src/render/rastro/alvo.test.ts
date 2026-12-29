import { describe, expect, it } from "vitest";
import type { TraceMap } from "../../constants/rastro";
import { createRandom } from "../../utils/aleatorio";
import { trackTarget } from "./alvo";
import { analyzeFrames } from "./analise";
import { estimateCamera } from "./camera";

const WIDTH = 126;
const HEIGHT = 224;
const STEP = 100;
const COUNT = 60;
const SKY = [96, 150, 214];
const CLOUD = [236, 238, 240];
const ORANGE = [240, 120, 30];

interface SceneOptions {
  isHidden?: (index: number) => boolean;
  getFlash?: (index: number) => number;
}

const getShake = (index: number) => ({
  x: Math.round(5 * Math.sin(index * 0.9)),
  y: Math.round(4 * Math.cos(index * 1.3)),
});

const getTarget = (index: number) => {
  const shake = getShake(index);
  return { x: 20 + index * 1.4 + shake.x, y: 60 + index * 1.6 + shake.y };
};

const random = createRandom(11);
const CLOUDS = Array.from({ length: 14 }, () => ({
  x: random() * WIDTH * 1.2 - 10,
  y: random() * HEIGHT,
  radius: 10 + random() * 14,
}));

const createFrame = (
  index: number,
  { isHidden, getFlash }: SceneOptions = {},
) => {
  const pixels = new Uint8Array(WIDTH * HEIGHT * 3);
  const shake = getShake(index);
  const target = getTarget(index);
  const flash = getFlash?.(index) ?? 0;
  const noise = createRandom(index + 1);
  for (let y = 0; y < HEIGHT; y += 1) {
    for (let x = 0; x < WIDTH; x += 1) {
      const isCloud = CLOUDS.some(
        (cloud) =>
          Math.hypot(
            x - shake.x - cloud.x - index * 0.1,
            (y - shake.y - cloud.y) * 1.6,
          ) < cloud.radius,
      );
      const isTarget =
        !isHidden?.(index) &&
        Math.abs(x + 0.5 - target.x) <= 4 &&
        Math.abs(y + 0.5 - target.y) <= 3;
      const color = isTarget ? ORANGE : isCloud ? CLOUD : SKY;
      const grain = (noise() - 0.5) * 10;
      const offset = (y * WIDTH + x) * 3;
      color.forEach((value, channel) => {
        pixels[offset + channel] = Math.min(
          255,
          Math.max(0, value + flash + grain),
        );
      });
    }
  }
  return pixels;
};

const createFrames = (options?: SceneOptions) =>
  Array.from({ length: COUNT }, (_, index) => createFrame(index, options));

const FRAMES = createFrames();

const track = (
  frames: Uint8Array[],
  marks: { index: number; x?: number; y?: number }[],
) =>
  trackTarget({
    frames,
    width: WIDTH,
    height: HEIGHT,
    windowShare: 0.05,
    step: STEP,
    seeds: marks.map(({ index, x, y }) => {
      const target = getTarget(index);
      return {
        time: index * STEP,
        x: (x ?? target.x) / WIDTH,
        y: (y ?? target.y) / HEIGHT,
        pixels: createFrame(index),
      };
    }),
  });

const getCenter = ({ samples }: TraceMap, index: number) => {
  const target = samples[index].targets[0];
  return target
    ? {
        x: (target.x + target.w / 2) * WIDTH,
        y: (target.y + target.h / 2) * HEIGHT,
      }
    : null;
};

const getError = (map: TraceMap, index: number) => {
  const center = getCenter(map, index);
  const target = getTarget(index);
  return center
    ? Math.hypot(center.x - target.x, center.y - target.y)
    : Infinity;
};

const getErrors = (map: TraceMap) =>
  map.samples.map((_, index) => getError(map, index));

describe("alvo", () => {
  it("segue um objeto pequeno para frente e para trás com tremor", () => {
    const map = track(FRAMES, [{ index: 30 }]);
    getErrors(map).forEach((error) => expect(error).toBeLessThan(3));
    expect(map.samples[10].targets[0].w * WIDTH).toBeLessThan(13);
  });

  it("aceita um toque fora do centro", () => {
    const { x, y } = getTarget(25);
    const map = track(FRAMES, [{ index: 25, x: x + 5, y: y - 5 }]);
    getErrors(map).forEach((error) => expect(error).toBeLessThan(3));
  });

  it("atravessa um clarão sem grudar no fundo", () => {
    const frames = createFrames({
      getFlash: (index) => (index >= 38 && index <= 42 ? 70 : 0),
    });
    const map = track(frames, [{ index: 20 }]);
    getErrors(map).forEach((error, index) => {
      if (error === Infinity) {
        expect(index).toBeGreaterThanOrEqual(38);
        expect(index).toBeLessThanOrEqual(42);
      } else {
        expect(error).toBeLessThan(5);
      }
    });
    expect(getError(map, 55)).toBeLessThan(3);
  });

  it("suspende a caixa na oclusão e retoma depois", () => {
    const isHidden = (index: number) => index >= 30 && index < 37;
    const map = track(createFrames({ isHidden }), [{ index: 15 }]);
    map.samples.forEach(({ targets }, index) => {
      if (index >= 31 && index < 36) expect(targets).toEqual([]);
    });
    expect(getError(map, 28)).toBeLessThan(3);
    expect(getError(map, 45)).toBeLessThan(3);
  });

  it("respeita cada ponto marcado e religa os trechos", () => {
    const isHidden = (index: number) => index >= 18 && index < 40;
    const frames = createFrames({ isHidden });
    const single = track(frames, [{ index: 5 }]);
    const double = track(frames, [{ index: 5 }, { index: 50 }]);
    [5, 50].forEach((index) => expect(getError(double, index)).toBeLessThan(1));
    expect(getError(double, 42)).toBeLessThan(3);
    expect(getError(double, 58)).toBeLessThan(3);
    expect(double.samples[28].targets).toEqual([]);
    expect(getError(single, 10)).toBeLessThan(3);
  });

  it("aceita um ponto entre duas amostras", () => {
    const frames = FRAMES;
    const target = getTarget(20);
    const map = trackTarget({
      frames,
      width: WIDTH,
      height: HEIGHT,
      windowShare: 0.05,
      step: STEP,
      seeds: [
        {
          time: 2040,
          x: target.x / WIDTH,
          y: target.y / HEIGHT,
          pixels: createFrame(20),
        },
      ],
    });
    getErrors(map).forEach((error) => expect(error).toBeLessThan(3));
  });

  it("gera sempre um único alvo e o mesmo resultado", () => {
    const frames = FRAMES;
    const first = track(frames, [{ index: 12 }]);
    expect(first).toEqual(track(frames, [{ index: 12 }]));
    first.samples.forEach(({ targets }) =>
      targets.forEach(({ id, score }) => {
        expect(id).toBe(1);
        expect(score).toBe(1);
      }),
    );
  });
});

describe("câmera na mão", () => {
  const input = { frames: FRAMES, width: WIDTH, height: HEIGHT };

  it("mede o deslocamento global entre quadros", () => {
    const { align } = estimateCamera(input);
    [
      [0, 7],
      [12, 30],
      [44, 21],
    ].forEach(([from, to]) => {
      const shift = align(from, to);
      const expected = {
        x: getShake(to).x - getShake(from).x,
        y: getShake(to).y - getShake(from).y,
      };
      expect(Math.abs(shift.x - expected.x)).toBeLessThanOrEqual(2);
      expect(Math.abs(shift.y - expected.y)).toBeLessThanOrEqual(2);
    });
  });

  it("isola o objeto em Movimento apesar do tremor e do clarão", () => {
    const frames = createFrames({
      getFlash: (index) => (index % 15 === 0 ? 24 : 0),
    });
    const map = analyzeFrames({ ...input, frames }, "movimento", STEP);
    const inner = map.samples.slice(5, -5);
    const found = inner.filter(({ targets }, position) => {
      const target = getTarget(position + 5);
      return targets.some(
        ({ x, y, w, h }) =>
          Math.hypot(
            (x + w / 2) * WIDTH - target.x,
            (y + h / 2) * HEIGHT - target.y,
          ) < 5,
      );
    });
    expect(found.length / inner.length).toBeGreaterThan(0.85);
    inner.forEach(({ targets }) =>
      targets.forEach(({ w, h }) => expect(w * h).toBeLessThan(0.25)),
    );
  });

  it("não cria caixas gigantes em Escuros e Claros", () => {
    (["escuros", "claros"] as const).forEach((detection) => {
      analyzeFrames(input, detection, STEP).samples.forEach(({ targets }) =>
        targets.forEach(({ w, h }) => expect(w * h).toBeLessThan(0.25)),
      );
    });
  });
});
