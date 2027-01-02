import { describe, expect, it } from "vitest";
import { clampTrim, FULL_TRIM } from "../../constants/clipe";
import {
  getTraceCaption,
  TRACE_SIZES,
  type AutomaticDetection,
  type TraceMap,
  type TraceScene,
} from "../../constants/rastro";
import { selectTraceScene, useRastroStore } from "../../store/useRastroStore";
import { createContext } from "../../testes/contexto";
import { createRandom } from "../../utils/aleatorio";
import {
  getCoverArea,
  getTargetsAt,
  hasVisibleTargets,
  placeTargets,
  toSourcePoint,
} from "./alvos";
import { analyzeFrames, getAnalysisSize, getAnalysisTimes } from "./analise";
import { drawTrace } from "./index";
import { getFrameArea, getLinks, getMarkColor, getWordParts } from "./marcas";
import { trackRegions } from "./rastreamento";
import { findRegions, type Region } from "./regioes";

const WIDTH = 90;
const HEIGHT = 160;
const OPTIONS = {
  threshold: 30,
  reach: 1,
  mergeDistance: -1,
  maxSpan: 0.8,
  maxCoverage: 0.22,
};

interface Box {
  x: number;
  y: number;
  size: number;
  value: number;
}

const paint = (base: number, boxes: Box[], channels = 3) => {
  const pixels = new Uint8Array(WIDTH * HEIGHT * channels).fill(base);
  boxes.forEach(({ x, y, size, value }) => {
    for (let row = Math.max(0, y); row < Math.min(HEIGHT, y + size); row += 1) {
      const start = (row * WIDTH + Math.max(0, x)) * channels;
      const end = (row * WIDTH + Math.min(WIDTH, x + size)) * channels;
      if (end > start) pixels.fill(value, start, end);
    }
  });
  return pixels;
};

const analyze = (
  base: number,
  count: number,
  getBoxes: (index: number) => Box[],
  detection: AutomaticDetection,
) =>
  analyzeFrames(
    {
      width: WIDTH,
      height: HEIGHT,
      frames: Array.from({ length: count }, (_, index) =>
        paint(base, getBoxes(index)),
      ),
    },
    detection,
    100,
  );

const getIds = ({ samples }: TraceMap) => [
  ...new Set(samples.flatMap(({ targets }) => targets.map(({ id }) => id))),
];

const createRegion = (x: number, y: number): Region => ({
  x,
  y,
  width: 10,
  height: 10,
  area: 100,
  strength: 0.6,
});

const createScene = (settings: Partial<TraceScene> = {}): TraceScene => ({
  ...selectTraceScene(useRastroStore.getState()),
  ...settings,
});

const SOURCE = {
  image: {} as CanvasImageSource,
  width: 1080,
  height: 1920,
};

const createMap = (): TraceMap => ({
  step: 100,
  samples: [0, 1].map((index) => ({
    time: index * 100,
    targets: [
      {
        id: 1,
        x: 0.1 + index * 0.2,
        y: 0.3,
        w: 0.2,
        h: 0.1,
        area: 0.02,
        score: 0.9,
      },
      { id: 4, x: 0.6, y: 0.6, w: 0.1, h: 0.1, area: 0.01, score: 0.4 },
    ],
  })),
});

describe("regiões", () => {
  it("separa blocos e mede cada um", () => {
    const evidence = paint(
      0,
      [
        { x: 10, y: 20, size: 12, value: 200 },
        { x: 50, y: 90, size: 20, value: 120 },
      ],
      1,
    );
    const regions = findRegions(evidence, WIDTH, HEIGHT, OPTIONS);
    expect(regions).toHaveLength(2);
    expect(regions).toContainEqual({
      x: 10,
      y: 20,
      width: 12,
      height: 12,
      area: 144,
      strength: 200 / 255,
    });
  });

  it("ignora pontos soltos e sinal abaixo do limite", () => {
    const evidence = paint(
      10,
      [
        { x: 10, y: 20, size: 1, value: 255 },
        { x: 40, y: 60, size: 20, value: 25 },
      ],
      1,
    );
    expect(findRegions(evidence, WIDTH, HEIGHT, OPTIONS)).toEqual([]);
  });

  it("descarta faixas que atravessam o quadro", () => {
    const evidence = new Uint8Array(WIDTH * HEIGHT);
    evidence.fill(200, WIDTH * 100, WIDTH * 120);
    expect(findRegions(evidence, WIDTH, HEIGHT, OPTIONS)).toEqual([]);
  });

  it("descarta manchas maiores que um quinto do quadro", () => {
    const evidence = paint(0, [{ x: 10, y: 20, size: 60, value: 200 }], 1);
    expect(findRegions(evidence, WIDTH, HEIGHT, OPTIONS)).toEqual([]);
  });

  it("junta pedaços próximos quando a distância permite", () => {
    const evidence = paint(
      0,
      [
        { x: 10, y: 20, size: 10, value: 200 },
        { x: 25, y: 20, size: 10, value: 200 },
      ],
      1,
    );
    const find = (mergeDistance: number) =>
      findRegions(evidence, WIDTH, HEIGHT, { ...OPTIONS, mergeDistance });
    expect(find(2)).toHaveLength(2);
    expect(find(6)).toHaveLength(1);
  });
});

describe("detecção", () => {
  it("acompanha dois objetos em movimento com o mesmo número", () => {
    const map = analyze(
      180,
      24,
      (index) => [
        { x: 5 + index * 3, y: 30, size: 12, value: 40 },
        { x: 70 - index * 2, y: 110, size: 16, value: 250 },
      ],
      "movimento",
    );
    expect(getIds(map)).toHaveLength(2);
    map.samples.slice(2, -2).forEach(({ targets }, position) => {
      const index = position + 2;
      expect(targets).toHaveLength(2);
      const first = targets.find(({ y }) => y < 0.5)!;
      expect(first.x * WIDTH).toBeCloseTo(5 + index * 3, 0);
      expect(first.w * WIDTH).toBeCloseTo(12, 0);
    });
  });

  it("não marca objeto parado no critério Movimento", () => {
    const map = analyze(
      180,
      12,
      () => [{ x: 20, y: 30, size: 20, value: 40 }],
      "movimento",
    );
    expect(getIds(map)).toEqual([]);
  });

  it("não marca o lugar vazio por onde o objeto já passou", () => {
    const getX = (index: number) => (index < 12 ? 10 : 10 + (index - 11) * 4);
    const map = analyze(
      180,
      24,
      (index) => [{ x: getX(index), y: 60, size: 14, value: 40 }],
      "movimento",
    );
    map.samples.slice(20, -1).forEach(({ targets }, position) => {
      expect(targets).toHaveLength(1);
      expect(targets[0].x * WIDTH).toBeGreaterThan(getX(position + 20) - 5);
    });
  });

  it("ignora mudança geral de luz", () => {
    const frames = Array.from({ length: 12 }, (_, index) =>
      paint(120 + index * 6, []),
    );
    const map = analyzeFrames(
      { width: WIDTH, height: HEIGHT, frames },
      "movimento",
    );
    expect(getIds(map)).toEqual([]);
  });

  it("acompanha o objeto quando a câmera também se mexe", () => {
    const random = createRandom(7);
    const texture = Array.from({ length: 40 * 40 }, () => random() * 160);
    const frames = Array.from({ length: 40 }, (_, index) => {
      const pan = Math.round(8 * Math.sin(index / 4));
      const pixels = new Uint8Array(WIDTH * HEIGHT * 3);
      for (let y = 0; y < HEIGHT; y += 1) {
        for (let x = 0; x < WIDTH; x += 1) {
          const column = Math.floor((x + pan + 20) / 5);
          const value = 40 + texture[Math.floor(y / 5) * 40 + column];
          pixels.fill(value, (y * WIDTH + x) * 3, (y * WIDTH + x + 1) * 3);
        }
      }
      for (let y = 70; y < 90; y += 1) {
        const start = (y * WIDTH + 2 + index * 2) * 3;
        for (let offset = 0; offset < 14 * 3; offset += 3) {
          pixels.set([255, 0, 0], start + offset);
        }
      }
      return pixels;
    });
    const map = analyzeFrames(
      { width: WIDTH, height: HEIGHT, frames },
      "movimento",
    );
    const { targets } = map.samples[20];
    const main = targets.reduce((best, target) =>
      target.score > best.score ? target : best,
    );
    expect(Math.abs((main.x + main.w / 2) * WIDTH - 49)).toBeLessThan(4);
    expect(Math.abs((main.y + main.h / 2) * HEIGHT - 80)).toBeLessThan(4);
  });

  it("separa escuros de claros", () => {
    const getBoxes = (index: number): Box[] => [
      { x: 10 + index, y: 30, size: 8, value: 20 },
      { x: 60 - index, y: 120, size: 8, value: 250 },
    ];
    const dark = analyze(150, 10, getBoxes, "escuros");
    const light = analyze(150, 10, getBoxes, "claros");
    expect(getIds(dark)).toEqual([1]);
    expect(getIds(light)).toEqual([1]);
    expect(dark.samples[5].targets[0].y * HEIGHT).toBeCloseTo(30, 0);
    expect(light.samples[5].targets[0].y * HEIGHT).toBeCloseTo(120, 0);
  });

  it("gera o mesmo mapa para os mesmos quadros", () => {
    const run = () =>
      analyze(
        180,
        10,
        (index) => [{ x: 5 + index * 4, y: 30, size: 12, value: 40 }],
        "movimento",
      );
    expect(run()).toEqual(run());
  });
});

describe("rastreamento", () => {
  const track = (detections: Region[][]) =>
    trackRegions(detections, WIDTH, HEIGHT, 100);

  it("mantém o número depois de até dois quadros perdidos", () => {
    const detections = Array.from({ length: 10 }, (_, index) =>
      index === 4 || index === 5 ? [] : [createRegion(5 + index * 4, 40)],
    );
    const map = track(detections);
    expect(getIds(map)).toEqual([1]);
    expect(map.samples.every(({ targets }) => targets.length === 1)).toBe(true);
    expect(map.samples[4].targets[0].x * WIDTH).toBeCloseTo(21, 0);
  });

  it("abre um número novo depois de três quadros perdidos", () => {
    const detections = Array.from({ length: 14 }, (_, index) =>
      index >= 5 && index <= 7 ? [] : [createRegion(30, 40)],
    );
    expect(getIds(track(detections))).toEqual([1, 2]);
  });

  it("não troca os números quando dois objetos se cruzam", () => {
    const detections = Array.from({ length: 15 }, (_, index) => [
      createRegion(5 + index * 5, 40),
      createRegion(75 - index * 5, 54),
    ]);
    const { samples } = track(detections);
    const rows = samples.map(
      ({ targets }) => targets.find(({ id }) => id === 1)!.y * HEIGHT,
    );
    rows.forEach((row) => expect(row).toBeCloseTo(40, 0));
  });

  it("mantém dois objetos separados enquanto as regiões se fundem", () => {
    const detections = Array.from({ length: 18 }, (_, index) => {
      const left = createRegion(5 + index * 4, 40);
      const right = createRegion(73 - index * 4, 46);
      if (Math.abs(left.x - right.x) > 12) return [left, right];
      const x = Math.min(left.x, right.x);
      const width = Math.abs(left.x - right.x) + 10;
      return [{ ...left, x, width, height: 16, area: 180 }];
    });
    const map = track(detections);
    expect(getIds(map)).toEqual([1, 2]);
    map.samples.forEach(({ targets }, index) => {
      expect(targets).toHaveLength(2);
      const first = targets.find(({ id }) => id === 1)!;
      expect(Math.abs(first.x * WIDTH - (5 + index * 4))).toBeLessThan(3);
      expect(first.w * WIDTH).toBeLessThan(13);
    });
  });

  it("descarta aparições curtas", () => {
    const detections = Array.from({ length: 10 }, (_, index) =>
      index < 3 ? [createRegion(30, 40)] : [],
    );
    expect(getIds(track(detections))).toEqual([]);
  });
});

describe("tempo do rastro", () => {
  it("interpola entre amostras de forma determinística", () => {
    const map = createMap();
    expect(getTargetsAt(map, 0)[0].x).toBeCloseTo(0.1);
    expect(getTargetsAt(map, 25)[0].x).toBeCloseTo(0.15);
    expect(getTargetsAt(map, 50)[0].x).toBeCloseTo(0.2);
    expect(getTargetsAt(map, 50)).toEqual(getTargetsAt(map, 50));
  });

  it("não devolve alvos fora do trecho", () => {
    const map = createMap();
    expect(getTargetsAt(map, -1)).toEqual([]);
    expect(getTargetsAt(map, 199)).toHaveLength(2);
    expect(getTargetsAt(map, 200)).toEqual([]);
  });

  it("amostra o trecho inteiro a 15 quadros por segundo", () => {
    const times = getAnalysisTimes(15000);
    expect(times).toHaveLength(226);
    expect(times.at(-1)).toBeCloseTo(15000);
  });

  it("limita o vídeo importado aos primeiros 15 segundos", () => {
    expect(clampTrim(40, FULL_TRIM)).toEqual({ start: 0, length: 15 });
    expect(clampTrim(6, FULL_TRIM)).toEqual({ start: 0, length: 6 });
  });

  it("reduz a análise mantendo a proporção", () => {
    expect(getAnalysisSize(1080, 1920)).toEqual({ width: 99, height: 176 });
    expect(getAnalysisSize(1920, 1080)).toEqual({ width: 176, height: 99 });
  });
});

describe("alvos na página", () => {
  const page = TRACE_SIZES["9:16"];
  const place = (settings: Partial<TraceScene>) =>
    placeTargets(
      createMap(),
      0,
      createScene(settings),
      getCoverArea(SOURCE, page),
      page,
    );

  it("filtra por sensibilidade e quantidade sem reprocessar", () => {
    expect(place({ sensitivity: 100 }).map(({ id }) => id)).toEqual([1, 4]);
    expect(place({ sensitivity: 10 }).map(({ id }) => id)).toEqual([1]);
    expect(
      place({ sensitivity: 100, maxTargets: 1 }).map(({ id }) => id),
    ).toEqual([1]);
  });

  it("sabe quando nada aparece na sensibilidade atual", () => {
    expect(hasVisibleTargets(createMap(), 60)).toBe(true);
    expect(hasVisibleTargets({ step: 100, samples: [] }, 100)).toBe(false);
    const weak = createMap();
    weak.samples.forEach((sample) =>
      sample.targets.forEach((target) => {
        target.score = 0.1;
      }),
    );
    expect(hasVisibleTargets(weak, 60)).toBe(false);
    expect(hasVisibleTargets(weak, 95)).toBe(true);
  });

  it("converte o toque para o ponto certo do vídeo em todo formato", () => {
    const point = { x: 0.42, y: 0.55 };
    Object.values(TRACE_SIZES).forEach((size) => {
      [
        { width: 1920, height: 1080 },
        { width: 1080, height: 1920 },
      ].forEach((source) => {
        const cover = getCoverArea(source, size);
        const touched = toSourcePoint(
          {
            x: cover.x + point.x * cover.width,
            y: cover.y + point.y * cover.height,
          },
          source,
          size,
        );
        expect(touched.x).toBeCloseTo(point.x);
        expect(touched.y).toBeCloseTo(point.y);
      });
    });
    expect(
      toSourcePoint(
        { x: 540, y: 960 },
        { width: 1920, height: 1080 },
        TRACE_SIZES["9:16"],
      ),
    ).toEqual({ x: 0.5, y: 0.5 });
  });

  it("cobre o quadro sem bordas em todos os formatos", () => {
    Object.values(TRACE_SIZES).forEach((size) => {
      [
        { width: 1920, height: 1080 },
        { width: 1080, height: 1920 },
      ].forEach((source) => {
        const cover = getCoverArea(source, size);
        expect(cover.x).toBeLessThanOrEqual(0);
        expect(cover.y).toBeLessThanOrEqual(0);
        expect(cover.x + cover.width).toBeGreaterThanOrEqual(size.width);
        expect(cover.y + cover.height).toBeGreaterThanOrEqual(size.height);
      });
    });
  });

  it("enquadra e converte o toque em 16:9", () => {
    const wide = TRACE_SIZES["16:9"];
    expect(wide).toEqual({ width: 1920, height: 1080 });
    const square = { width: 1000, height: 1000 };
    expect(getCoverArea(square, wide)).toEqual({
      x: 0,
      y: -420,
      width: 1920,
      height: 1920,
    });
    expect(toSourcePoint({ x: 960, y: 540 }, square, wide)).toEqual({
      x: 0.5,
      y: 0.5,
    });
    expect(toSourcePoint({ x: 480, y: 60 }, square, wide)).toEqual({
      x: 0.25,
      y: 0.25,
    });
    expect(
      toSourcePoint({ x: 480, y: 270 }, { width: 3840, height: 2160 }, wide),
    ).toEqual({ x: 0.25, y: 0.25 });
  });

  it("desloca o enquadramento sem abrir borda e mantém o toque exato", () => {
    const wide = TRACE_SIZES["16:9"];
    [0, 0.42, 1].forEach((focusY) => {
      const source = { width: 540, height: 960, focusY };
      const cover = getCoverArea(source, wide);
      expect(cover.y).toBeLessThanOrEqual(0);
      expect(cover.y + cover.height).toBeGreaterThanOrEqual(wide.height);
      const touched = toSourcePoint({ x: 1440, y: 270 }, source, wide);
      expect(touched.x).toBeCloseTo(0.75);
      expect(cover.y + touched.y * cover.height).toBeCloseTo(270);
    });
  });

  it("deixa de fora alvos cortados pelo enquadramento", () => {
    const wide = { width: 1920, height: 1080 };
    const targets = placeTargets(
      createMap(),
      0,
      createScene({ sensitivity: 100 }),
      getCoverArea(wide, page),
      page,
    );
    expect(targets.map(({ id }) => id)).toEqual([4]);
  });
});

describe("marcações", () => {
  const area = { x: 100, y: 200, width: 300, height: 120 };

  it("segue o objeto ou usa um módulo quadrado no mesmo centro", () => {
    const dynamic = getFrameArea(area, "objeto");
    const fixed = getFrameArea(area, "fixo");
    expect(dynamic.width).toBeGreaterThan(area.width);
    expect(fixed.width).toBe(fixed.height);
    [dynamic, fixed].forEach(({ x, y, width, height }) => {
      expect(x + width / 2).toBe(250);
      expect(y + height / 2).toBe(260);
    });
  });

  it("dá a cada número uma cor fixa no modo aleatório", () => {
    const scene = createScene({ markColorMode: "aleatorio" });
    expect(getMarkColor(scene, 2)).toBe(getMarkColor(scene, 2));
    expect(getMarkColor(scene, 1)).not.toBe(getMarkColor(scene, 2));
  });

  it("usa a cor da mídia quando existe", () => {
    const scene = createScene({
      markColorMode: "midia",
      mediaColor: "#FF2A2A",
    });
    expect(getMarkColor(scene, 1)).toBe("#FF2A2A");
  });

  it("divide a palavra em letras ou fragmentos", () => {
    expect(getWordParts("gap")).toEqual(["g", "a", "p"]);
    expect(getWordParts("mar céu")).toEqual(["mar", "céu"]);
    expect(getWordParts("  ")).toEqual(["g", "a", "p"]);
  });

  it("liga vizinhos uma vez só e para na borda das marcações", () => {
    const targets = [1, 2].map((id) => ({
      id,
      order: id - 1,
      score: 1,
      area,
      frame: { x: id * 200, y: 100, width: 100, height: 100 },
      color: "#00AEEF",
    }));
    expect(getLinks(targets, TRACE_SIZES["9:16"])).toEqual([
      { fromX: 300, fromY: 150, toX: 400, toY: 150, color: "#00AEEF" },
    ]);
  });
});

describe("desenho do rastro", () => {
  const draw = (settings: Partial<TraceScene>) => {
    const painted = createContext();
    drawTrace(
      painted.context,
      SOURCE,
      createMap(),
      createScene({ sensitivity: 100, ...settings }),
      0,
    );
    return painted;
  };
  const isPage = ({ width, height }: { width: number; height: number }) =>
    width === 1080 && height === 1920;

  it("cobre a página com a cor do fundo só no Vazado e no Escurecido", () => {
    expect(draw({ background: "video" }).rects.some(isPage)).toBe(false);
    expect(draw({ background: "vazado" }).rects.some(isPage)).toBe(true);
    expect(draw({ background: "escurecido" }).rects.some(isPage)).toBe(true);
  });

  it("recorta exatamente os vãos dos alvos no Vazado", () => {
    const { context } = createContext();
    const cuts: number[][] = [];
    const tracked = new Proxy(context, {
      get: (target, key) =>
        key === "rect"
          ? (...values: number[]) => cuts.push(values)
          : Reflect.get(target, key),
      set: (target, key, value) => Reflect.set(target, key, value),
    });
    drawTrace(
      tracked,
      SOURCE,
      createMap(),
      createScene({ sensitivity: 100, background: "vazado" }),
      0,
    );
    expect(cuts).toHaveLength(2);
    const { x, y, width, height } = getFrameArea(
      { x: 108, y: 576, width: 216, height: 192 },
      "objeto",
    );
    [x, y, width, height].forEach((value, index) =>
      expect(cuts[0][index]).toBeCloseTo(value),
    );
  });

  it("escreve o número do objeto e a ficha", () => {
    const written = draw({ mark: "indice" }).texts.map(({ text }) => text);
    expect(written).toEqual(["01", "04", "gap[] · 2027"]);
  });

  it("distribui a palavra entre os alvos visíveis", () => {
    const written = draw({
      mark: "palavra",
      word: "oi",
      hasCaption: false,
    }).texts.map(({ text }) => text);
    expect(written).toEqual(["o", "i"]);
  });

  it("assina com o nome escolhido", () => {
    expect(getTraceCaption({ captionName: " peu " })).toBe("peu[] · 2027");
  });
});
