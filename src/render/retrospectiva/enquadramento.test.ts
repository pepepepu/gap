import { afterEach, describe, expect, it } from "vitest";
import {
  DEFAULT_FRAMING,
  type Framing,
  type GapRatio,
  type GridSize,
  type RetrospectiveScene,
} from "../../constants/retrospectiva";
import { useRetrospectivaStore } from "../../store/useRetrospectivaStore";
import { createScene } from "../../testes/cena";
import { createContext } from "../../testes/contexto";
import type { Area } from "../geometria";
import {
  getVisibleArea,
  isDefaultFraming,
  panFraming,
  zoomFraming,
} from "./enquadramento";
import { drawFocusedPhoto, drawRetrospective } from "./index";
import { getFinalTime } from "./tempo";

const SOURCES = [
  { width: 720, height: 405 },
  { width: 900, height: 1200 },
  { width: 1000, height: 1000 },
  { width: 300, height: 1200 },
];
const AREAS: Area[] = [
  { x: 0, y: 0, width: 250, height: 333 },
  { x: 40, y: 80, width: 460, height: 460 },
  { x: 10, y: 20, width: 463, height: 320 },
  { x: 0, y: 0, width: 240, height: 210 },
];

const forEachPair = (
  run: (source: (typeof SOURCES)[number], area: Area) => void,
) => SOURCES.forEach((source) => AREAS.forEach((area) => run(source, area)));

const expectCovered = (
  framing: Framing,
  source: (typeof SOURCES)[number],
  area: Area,
) => {
  const visible = getVisibleArea(framing, source, area);
  expect(visible.x).toBeGreaterThanOrEqual(-1e-9);
  expect(visible.y).toBeGreaterThanOrEqual(-1e-9);
  expect(visible.x + visible.width).toBeLessThanOrEqual(source.width + 1e-6);
  expect(visible.y + visible.height).toBeLessThanOrEqual(source.height + 1e-6);
  expect(visible.width / visible.height).toBeCloseTo(
    area.width / area.height,
    6,
  );
};

const getCenter = (area: Area) => ({
  x: area.x + area.width / 2,
  y: area.y + area.height / 2,
});

const getSourcePoint = (
  framing: Framing,
  source: (typeof SOURCES)[number],
  area: Area,
  point: { x: number; y: number },
) => {
  const visible = getVisibleArea(framing, source, area);
  return {
    x: visible.x + ((point.x - area.x) / area.width) * visible.width,
    y: visible.y + ((point.y - area.y) / area.height) * visible.height,
  };
};

describe("cobertura do vão", () => {
  it("centraliza a imagem inteira possível no padrão", () => {
    expect(
      getVisibleArea(DEFAULT_FRAMING, SOURCES[0], { width: 405, height: 405 }),
    ).toEqual({ x: 157.5, y: 0, width: 405, height: 405 });
  });

  it("nunca mostra borda, mesmo com valores fora do limite", () => {
    forEachPair((source, area) =>
      [0.2, 1, 1.4, 3, 9].forEach((zoom) =>
        [-5, -1, -0.3, 0, 0.7, 1, 4].forEach((pan) => {
          expectCovered({ zoom, panX: pan, panY: -pan }, source, area);
        }),
      ),
    );
  });

  it("continua coberto depois de qualquer sequência de gestos", () => {
    forEachPair((source, area) => {
      let framing = DEFAULT_FRAMING;
      for (let step = 0; step < 120; step += 1) {
        const noise = ((step * 7919) % 1000) / 1000;
        const delta = { x: (noise - 0.5) * 900, y: (0.4 - noise) * 700 };
        const point = {
          x: area.x + noise * area.width,
          y: area.y + (1 - noise) * area.height,
        };
        framing =
          step % 2 === 0
            ? panFraming(framing, source, area, delta)
            : zoomFraming(framing, source, area, point, 0.5 + noise * 3.5);
        expect(framing.zoom).toBeGreaterThanOrEqual(1);
        expect(framing.zoom).toBeLessThanOrEqual(3);
        expect(Math.abs(framing.panX)).toBeLessThanOrEqual(1);
        expect(Math.abs(framing.panY)).toBeLessThanOrEqual(1);
        AREAS.forEach((other) => expectCovered(framing, source, other));
      }
    });
  });
});

describe("gestos", () => {
  const area = AREAS[1];
  const source = SOURCES[1];
  const start = { zoom: 2, panX: 0.2, panY: -0.1 };

  it("a imagem acompanha o dedo", () => {
    const center = getCenter(area);
    const moved = panFraming(start, source, area, { x: 30, y: -20 });
    const before = getSourcePoint(start, source, area, center);
    const after = getSourcePoint(moved, source, area, {
      x: center.x + 30,
      y: center.y - 20,
    });
    expect(after.x).toBeCloseTo(before.x, 6);
    expect(after.y).toBeCloseTo(before.y, 6);
  });

  it("aproxima mantendo o ponto sob os dedos", () => {
    const point = { x: area.x + 180, y: area.y + 260 };
    const zoomed = zoomFraming(start, source, area, point, 2.6);
    const before = getSourcePoint(start, source, area, point);
    const after = getSourcePoint(zoomed, source, area, point);
    expect(after.x).toBeCloseTo(before.x, 6);
    expect(after.y).toBeCloseTo(before.y, 6);
  });

  it("volta ao padrão ao afastar tudo em uma imagem da mesma proporção", () => {
    const square = SOURCES[2];
    const zoomed = zoomFraming(start, square, area, getCenter(area), 1);
    expect(isDefaultFraming(zoomed)).toBe(true);
  });
});

const createFramedScene = (settings: Partial<RetrospectiveScene>) => {
  const framing = { zoom: 2, panX: 0.5, panY: -0.4 };
  const scene = createScene(3, { coverId: 2, ...settings }, [2]);
  scene.photos.forEach((photo) => {
    [photo.source, ...(photo.frames ?? [])].forEach((canvas) =>
      Object.assign(canvas, { width: 720, height: 405 }),
    );
  });
  scene.photos[1].framing = framing;
  return scene;
};

const recordImages = (
  draw: (context: CanvasRenderingContext2D) => unknown,
  frames: HTMLCanvasElement[],
) => {
  const { context } = createContext();
  const calls: { frame: number; visible: Area; target: Area }[] = [];
  Object.assign(context, {
    drawImage: (image: HTMLCanvasElement, ...values: number[]) => {
      if (!frames.includes(image)) return;
      const toArea = ([x, y, width, height]: number[]) => ({
        x,
        y,
        width,
        height,
      });
      calls.push({
        frame: frames.indexOf(image),
        visible: toArea(values.slice(0, 4)),
        target: toArea(values.slice(4)),
      });
    },
  });
  draw(context);
  return calls;
};

describe("renderizador", () => {
  const ratios: GapRatio[] = ["compacto", "quadrado", "retrato"];
  const sizes: GridSize[] = ["6", "9", "12"];
  const settings: Partial<RetrospectiveScene>[] = [
    ...ratios.map((gapRatio) => ({ gapRatio })),
    ...sizes.map((gridSize) => ({ model: "grid" as const, gridSize })),
    { model: "grid", gridSize: "9", symbol: "nenhum" },
  ];

  it("usa o mesmo recorte na prévia isolada e na página", () => {
    settings.forEach((setting) => {
      const scene = createFramedScene(setting);
      const photo = scene.photos[1];
      const frames = photo.frames ?? [];
      const time = getFinalTime(scene);
      const page = recordImages(
        (context) => drawRetrospective(context, scene, time),
        frames,
      );
      const again = recordImages(
        (context) => drawRetrospective(context, scene, time),
        frames,
      );
      const [focused] = recordImages(
        (context) => drawFocusedPhoto(context, scene, photo, 700),
        frames,
      );

      expect(page.length).toBeGreaterThan(0);
      expect(again).toEqual(page);
      expect(focused.frame).toBe(7);
      page.forEach(({ visible, target }) => {
        expect(visible.width).toBeCloseTo(focused.visible.width, 6);
        expect(visible.height).toBeCloseTo(focused.visible.height, 6);
        expect(visible.x).toBeCloseTo(focused.visible.x, 6);
        expect(visible.y).toBeCloseTo(focused.visible.y, 6);
        expect(target.width / target.height).toBeCloseTo(
          focused.target.width / focused.target.height,
          6,
        );
      });
    });
  });

  it("informa onde está o vão da prévia isolada", () => {
    const scene = createFramedScene({ model: "grid" });
    const { context } = createContext();
    const gap = drawFocusedPhoto(context, scene, scene.photos[1], 0);
    expect(gap?.width).toBeGreaterThan(500);
  });
});

describe("enquadramento no lote", () => {
  const { getState } = useRetrospectivaStore;
  const framing = { zoom: 1.8, panX: 0.4, panY: -1 };
  const createSample = () => {
    const source = { width: 720, height: 405 } as HTMLCanvasElement;
    return { source, frames: [source], color: "#222222" };
  };
  const addVideo = () => {
    getState().startProcessing("importacao");
    getState().addPhoto({
      ...createSample(),
      name: "video.mp4",
      lastModified: 0,
      clip: { file: new Blob(["video"]), duration: 9, start: 0, length: 2.5 },
    });
    getState().finishProcessing("importacao");
    return getState().photos[0].id;
  };

  afterEach(() => getState().reset());

  it("continua igual depois de trocar o trecho", () => {
    const id = addVideo();
    expect(getState().photos[0].framing).toEqual(DEFAULT_FRAMING);
    getState().setFraming(id, framing);
    getState().startProcessing("trecho");
    getState().replaceSample(id, {
      ...createSample(),
      trim: { start: 4, length: 1 },
      averageColor: null,
    });
    expect(getState().photos[0]).toMatchObject({
      framing,
      clip: { start: 4, length: 1 },
    });
  });

  it("fica travado durante qualquer processamento", () => {
    const id = addVideo();
    (["importacao", "fundo", "trecho", "video"] as const).forEach(
      (processing) => {
        getState().startProcessing(processing);
        getState().setFraming(id, framing);
        expect(getState().photos[0].framing).toEqual(DEFAULT_FRAMING);
        getState().finishProcessing(processing);
      },
    );
  });

  it("sai da prévia isolada quando o item é removido", () => {
    const id = addVideo();
    getState().setFocus(id);
    getState().removePhoto(id);
    expect(getState().focusId).toBeNull();
  });
});
