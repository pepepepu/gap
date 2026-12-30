import { describe, expect, it } from "vitest";
import type { TraceMap } from "../../constants/rastro";
import { createRandom } from "../../utils/aleatorio";
import { trackTargets, type TargetRequest } from "./alvo";
import { analyzeFrames } from "./analise";
import { estimateCamera } from "./camera";
import { getPatchSize, type FrameStream } from "./quadros";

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

interface SceneObject {
  color: number[];
  core: number[];
  width: number;
  height: number;
  start: { x: number; y: number };
  speed: { x: number; y: number };
}

interface PaintedScene {
  isHidden?: (id: number, index: number) => boolean;
  getBand?: (index: number) => number | null;
  objects?: SceneObject[];
}

const SOURCE = { width: 720, height: 1280 };
const GRAY = [70, 74, 82];
const BAND_WIDTH = 90;
const OBJECTS: SceneObject[] = [
  [[240, 120, 30], [250, 210, 60], 26, 20, 150, 420, 4.2, 5.5],
  [[200, 30, 50], [40, 40, 46], 22, 22, 520, 300, -3.4, 6],
  [[28, 30, 36], [200, 40, 40], 24, 18, 360, 760, 3, -4.5],
  [[30, 140, 70], [230, 230, 90], 20, 24, 600, 900, -4.6, -3],
  [[120, 40, 160], [240, 170, 220], 24, 22, 120, 980, 5, -2.4],
].map((values): SceneObject => {
  const [color, core, width, height, x, y, speedX, speedY] = values as [
    number[],
    number[],
    ...number[],
  ];
  return {
    color,
    core,
    width,
    height,
    start: { x, y },
    speed: { x: speedX, y: speedY },
  };
});

const getJolt = (index: number) => ({
  x:
    34 * Math.sin(index * 0.8) +
    (index % 13 === 6 ? 46 : 0) -
    (index % 17 === 9 ? 40 : 0),
  y: 28 * Math.cos(index * 1.1) + (index % 11 === 4 ? -44 : 0),
});

const getPlace = ({ start, speed }: SceneObject, index: number) => {
  const jolt = getJolt(index);
  return {
    x: start.x + speed.x * index + jolt.x,
    y: start.y + speed.y * index + jolt.y,
  };
};

const SKY_MAP = { margin: 160, width: 1080, height: 1640, cell: 2 };
const skyColumns = SKY_MAP.width / SKY_MAP.cell;
const cloudMap = Uint8Array.from(
  { length: skyColumns * (SKY_MAP.height / SKY_MAP.cell) },
  (_, position) => {
    const x = (position % skyColumns) * SKY_MAP.cell - SKY_MAP.margin;
    const row = Math.floor(position / skyColumns);
    const y = row * SKY_MAP.cell - SKY_MAP.margin;
    const isInside = CLOUDS.some(
      (cloud) =>
        Math.hypot(x - cloud.x * 5.7, (y - cloud.y * 5.7) * 1.6) <
        cloud.radius * 5.7,
    );
    return isInside ? 1 : 0;
  },
);

const hasCloud = (x: number, y: number) => {
  const column = Math.round((x + SKY_MAP.margin) / SKY_MAP.cell);
  const row = Math.round((y + SKY_MAP.margin) / SKY_MAP.cell);
  return cloudMap[row * skyColumns + column] === 1;
};

const paint = (
  index: number,
  { isHidden, getBand, objects = OBJECTS }: PaintedScene,
) => {
  const jolt = getJolt(index);
  const band = getBand?.(index) ?? null;
  const placed = objects.map((object, order) => ({
    ...object,
    ...getPlace(object, index),
    isHidden: isHidden?.(order + 1, index) ?? false,
  }));
  return (x: number, y: number) => {
    const isCloud = hasCloud(x - jolt.x - index * 0.5, y - jolt.y);
    const isGround = y - jolt.y > 1120 + 30 * Math.sin((x - jolt.x) / 40);
    let color = isGround ? GRAY : isCloud ? CLOUD : SKY;
    placed.forEach((object) => {
      if (object.isHidden) return;
      const offsetX = Math.abs(x - object.x);
      const offsetY = Math.abs(y - object.y);
      if (offsetX > object.width / 2 || offsetY > object.height / 2) return;
      const isCore = offsetX < object.width / 4 && y > object.y && offsetY < 6;
      color = isCore ? object.core : object.color;
    });
    if (band === null) return color;
    const distance = Math.abs(x + y * 0.3 - band) / BAND_WIDTH;
    const light = distance < 1 ? Math.min(1, (1 - distance) * 1.8) : 0;
    return color.map((value) => value + (255 - value) * light);
  };
};

const createStream = (scene: PaintedScene = {}): FrameStream => ({
  ...SOURCE,
  count: COUNT,
  step: STEP,
  open: async (time) => {
    const getColor = paint(Math.round(time / STEP), scene);
    return {
      time,
      read: (regions) =>
        regions.map((region) => {
          const { columns, rows } = getPatchSize(region);
          const pixels = new Uint8Array(columns * rows * 3);
          const noise = createRandom(Math.round(time) + 1);
          for (let row = 0; row < rows; row += 1) {
            for (let column = 0; column < columns; column += 1) {
              const color = getColor(
                region.x + ((column + 0.5) * region.width) / columns,
                region.y + ((row + 0.5) * region.height) / rows,
              );
              const grain = (noise() - 0.5) * 12;
              color.forEach((value, channel) => {
                pixels[(row * columns + column) * 3 + channel] = Math.min(
                  255,
                  Math.max(0, value + grain),
                );
              });
            }
          }
          return pixels;
        }),
    };
  },
});

const request = (
  id: number,
  marks: number[],
  offset = { x: 0, y: 0 },
): TargetRequest => ({
  id,
  windowShare: 0.05,
  anchors: marks.map((index) => {
    const place = getPlace(OBJECTS[id - 1], index);
    return {
      time: index * STEP,
      x: (place.x + offset.x) / SOURCE.width,
      y: (place.y + offset.y) / SOURCE.height,
    };
  }),
});

const getError = ({ samples }: TraceMap, id: number, index: number) => {
  const target = samples[index].targets.find((other) => other.id === id);
  if (!target) return Infinity;
  const place = getPlace(OBJECTS[id - 1], index);
  return Math.hypot(
    (target.x + target.w / 2) * SOURCE.width - place.x,
    (target.y + target.h / 2) * SOURCE.height - place.y,
  );
};

const getErrors = (map: TraceMap, id: number) =>
  map.samples.map((_, index) => getError(map, id, index));

const getAverage = (values: number[]) =>
  values.reduce((total, value) => total + value, 0) / values.length;

const IDS = [1, 2, 3, 4, 5];

describe("alvo", { timeout: 30000 }, () => {
  it("segue cinco objetos pequenos sob tremor brusco", async () => {
    const map = await trackTargets(
      createStream(),
      IDS.map((id) => request(id, [30])),
    );
    IDS.forEach((id) => {
      const errors = getErrors(map, id);
      expect(Math.max(...errors)).toBeLessThan(12);
      expect(getAverage(errors)).toBeLessThan(4);
    });
    map.samples.forEach(({ targets }) =>
      expect(targets.map(({ id }) => id)).toEqual(IDS),
    );
  });

  it("recupera cada alvo depois da faixa de sol", async () => {
    const getBand = (index: number) =>
      index >= 20 && index <= 46 ? (index - 20) * 42 : null;
    const map = await trackTargets(
      createStream({ getBand }),
      IDS.map((id) => request(id, [8])),
    );
    IDS.forEach((id) => {
      const seen = getErrors(map, id).filter((error) => error < Infinity);
      expect(getAverage(seen)).toBeLessThan(4);
      expect(Math.max(...seen)).toBeLessThan(12);
      expect(seen.length).toBeGreaterThan(COUNT * 0.8);
      expect(getError(map, id, 56)).toBeLessThan(8);
    });
  });

  it("aceita um toque fora do centro", async () => {
    const map = await trackTargets(createStream(), [
      request(1, [25], { x: 18, y: -16 }),
    ]);
    getErrors(map, 1).forEach((error) => expect(error).toBeLessThan(12));
  });

  it("suspende a caixa na oclusão e reencontra sozinho", async () => {
    const isHidden = (id: number, index: number) =>
      id === 1 && index >= 30 && index < 40;
    const map = await trackTargets(createStream({ isHidden }), [
      request(1, [10]),
      request(2, [10]),
    ]);
    for (let index = 30; index < 40; index += 1) {
      expect(getError(map, 1, index)).toBe(Infinity);
    }
    expect(getError(map, 1, 28)).toBeLessThan(10);
    expect(getError(map, 1, 44)).toBeLessThan(10);
    expect(getAverage(getErrors(map, 2))).toBeLessThan(4);
  });

  it("interpola lacunas curtas", async () => {
    const isHidden = (_: number, index: number) => index >= 30 && index < 33;
    const map = await trackTargets(createStream({ isHidden }), [
      request(1, [10]),
    ]);
    [30, 31, 32].forEach((index) =>
      expect(getError(map, 1, index)).toBeLessThan(20),
    );
  });

  it("funde duas âncoras do mesmo alvo sem salto", async () => {
    const isHidden = (_: number, index: number) => index >= 26 && index < 32;
    const map = await trackTargets(createStream({ isHidden }), [
      request(1, [6, 52]),
      request(3, [6, 52]),
    ]);
    [1, 3].forEach((id) => {
      [6, 52].forEach((index) =>
        expect(getError(map, id, index)).toBeLessThan(4),
      );
      const seen = getErrors(map, id).filter((error) => error < Infinity);
      expect(Math.max(...seen)).toBeLessThan(12);
      expect(seen.length).toBeGreaterThanOrEqual(COUNT - 6);
    });
  });

  it("não troca de alvo quando dois objetos iguais passam perto", async () => {
    const objects = OBJECTS.slice(0, 2).map((object) => ({
      ...object,
      color: OBJECTS[0].color,
      core: OBJECTS[0].core,
    }));
    const map = await trackTargets(createStream({ objects }), [
      request(1, [5]),
      request(2, [5]),
    ]);
    expect(getAverage(getErrors(map, 1))).toBeLessThan(6);
    expect(getAverage(getErrors(map, 2))).toBeLessThan(6);
  });

  it("não deixa dois alvos presos ao mesmo objeto", async () => {
    const isHidden = (id: number, index: number) => id === 2 && index >= 20;
    const objects = OBJECTS.slice(0, 2).map((object) => ({
      ...object,
      color: OBJECTS[0].color,
      core: OBJECTS[0].core,
    }));
    const map = await trackTargets(createStream({ objects, isHidden }), [
      request(1, [5]),
      request(2, [5]),
    ]);
    expect(getAverage(getErrors(map, 1))).toBeLessThan(6);
    map.samples
      .slice(24)
      .forEach(({ targets }) =>
        expect(targets.map(({ id }) => id)).toEqual([1]),
      );
  });

  it("reaproveita a leitura da câmera e repete o resultado", async () => {
    const reading = { camera: [], brightness: [], times: [] };
    const targets = [request(2, [12])];
    const first = await trackTargets(createStream(), targets, reading);
    const second = await trackTargets(createStream(), targets, reading);
    expect(reading.camera).toHaveLength(COUNT);
    expect(second).toEqual(first);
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
