import { describe, expect, it } from "vitest";
import {
  DEMO_DAYS,
  MIN_CALENDAR_MONTH,
  toMonthIndex,
} from "../../constants/calendario";
import {
  STORY_MARGINS,
  VIDEO_SIZE,
  type CalendarRhythm,
  type Pace,
  type RetrospectiveScene,
  type VideoDuration,
} from "../../constants/retrospectiva";
import { createScene } from "../../testes/cena";
import { createContext } from "../../testes/contexto";
import { getContrast } from "../../utils/cor";
import type { Area } from "../geometria";
import { drawCalendar, findDayAt, getCalendarLayout } from "./calendario";
import { getVisibleArea } from "./enquadramento";
import { getCalendarDays } from "./ritmoDoCalendario";
import { drawRetrospective } from "./index";
import {
  getFinalTime,
  getFrameKey,
  getSequence,
  getStep,
  getTimeline,
  obterDuracaoCicloMs,
} from "./tempo";

const PAPER = "#F2F2EC";
const INK = "#141416";
const RHYTHMS: CalendarRhythm[] = ["cascata", "pulsando"];
const PACES: Pace[] = ["lento", "medio", "rapido"];
const DURATIONS: VideoDuration[] = ["10", "15", "20"];

const createCalendar = (
  photos: number,
  settings: Partial<RetrospectiveScene> = {},
  videos: number[] = [],
) =>
  createScene(
    photos,
    { model: "calendar", leftText: "jan", rightText: "27", ...settings },
    videos,
  );

const paint = (scene: RetrospectiveScene, timeMs: number) => {
  const { context, texts, rects } = createContext();
  const images: { image: number; area: Area; start: number }[] = [];
  let strokes = 0;
  const recorded = new Proxy(context, {
    get: (target, key) => {
      if (key === "stroke") return () => (strokes += 1);
      return Reflect.get(target, key) as unknown;
    },
    set: (target, key, value) => Reflect.set(target, key, value),
  });
  drawCalendar(recorded, {
    ...getTimeline(scene),
    scene,
    sequence: getSequence(scene),
    step: getStep(scene, timeMs),
    cut: getStep(scene, timeMs),
    paper: PAPER,
    textColor: INK,
    plate: null,
    paintImage: (image, area, start = 0) => images.push({ image, area, start }),
    getColor: () => INK,
  });
  const { title, cells } = getCalendarLayout(scene);
  const isTitle = ({ y }: Area) => y < title.y + title.height;
  return {
    texts,
    rects,
    images,
    strokes,
    cells,
    titleImage: images.find(({ area }) => isTitle(area))?.image ?? null,
    days: images
      .filter(({ area }) => !isTitle(area))
      .map(
        ({ area }) =>
          cells.findIndex(({ x, y }) => x === area.x && y === area.y) + 1,
      ),
  };
};

describe("página do calendário", () => {
  it.each([0, 1, 4, 7, 121])("cabe na área segura no mês %i", (offset) => {
    const scene = createCalendar(31, {
      calendarMonth: MIN_CALENDAR_MONTH + offset,
    });
    const { cells, title } = getCalendarLayout(scene);
    const last = cells[cells.length - 1];
    expect(title.y).toBeGreaterThanOrEqual(STORY_MARGINS.top);
    expect(last.y + last.height).toBeLessThanOrEqual(
      VIDEO_SIZE.height - STORY_MARGINS.bottom - 60,
    );
    cells.forEach(({ x, width, height }) => {
      expect(x).toBeGreaterThanOrEqual(STORY_MARGINS.side);
      expect(x + width).toBeLessThanOrEqual(
        VIDEO_SIZE.width - STORY_MARGINS.side,
      );
      expect(height / width).toBeGreaterThan(1.2);
      expect(height / width).toBeLessThanOrEqual(1.34);
    });
  });

  it("escreve todos os dias e deixa o começo do mês em branco", () => {
    const scene = createCalendar(0);
    const { texts, cells } = paint(scene, 0);
    const numbers = texts.filter(({ text }) => /^\d{2}$/.test(text)).slice(-31);
    expect(numbers.map(({ text }) => text)).toEqual(
      Array.from({ length: 31 }, (_, index) =>
        String(index + 1).padStart(2, "0"),
      ),
    );
    expect(findDayAt(scene, { x: 70, y: cells[0].y + 20 })).toBeNull();
    expect(findDayAt(scene, { x: cells[8].x + 5, y: cells[8].y + 5 })).toBe(9);
  });

  it("usa o delimitador só no título", () => {
    const end = obterDuracaoCicloMs(createCalendar(31)) - 1;
    expect(paint(createCalendar(31), end).strokes).toBe(2);
    expect(paint(createCalendar(2), end).strokes).toBe(2);
    expect(paint(createCalendar(31, { symbol: "nenhum" }), end).strokes).toBe(
      0,
    );
  });

  it("mantém textos longos em uma linha dentro da página", () => {
    const text = "W".repeat(28);
    const scene = createCalendar(4, { leftText: text, rightText: text });
    const sides = paint(scene, 0).texts.filter((item) => item.text === text);
    expect(sides).toHaveLength(2);
    expect(sides[0].baseline).toBe(sides[1].baseline);
    expect(sides[0].left).toBeGreaterThanOrEqual(64 - 0.01);
    expect(sides[1].right).toBeLessThanOrEqual(1016 + 0.01);
  });

  it("dá contraste ao número dos dias preenchidos", () => {
    expect(getContrast(INK, PAPER)).toBeGreaterThan(4.5);
    const scene = createCalendar(1);
    const { rects, cells } = paint(scene, obterDuracaoCicloMs(scene) - 1);
    expect(rects).toContainEqual({
      x: cells[0].x,
      y: cells[0].y,
      width: 52,
      height: 42,
    });
  });

  it("preenche a célula sem bordas com qualquer enquadramento", () => {
    const [cell] = getCalendarLayout(createCalendar(1)).cells;
    [
      { width: 1600, height: 900 },
      { width: 900, height: 1600 },
    ].forEach((source) =>
      [1, 1.7, 3].forEach((zoom) =>
        [-1, 0, 1].forEach((pan) => {
          const visible = getVisibleArea(
            { zoom, panX: pan, panY: -pan },
            source,
            cell,
          );
          expect(visible.x).toBeGreaterThanOrEqual(0);
          expect(visible.x + visible.width).toBeLessThanOrEqual(
            source.width + 0.001,
          );
          expect(visible.y + visible.height).toBeLessThanOrEqual(
            source.height + 0.001,
          );
          expect(visible.width / visible.height).toBeCloseTo(
            cell.width / cell.height,
            5,
          );
        }),
      ),
    );
  });

  it("mostra dias de exemplo antes das fotos", () => {
    const scene = createCalendar(0);
    expect(paint(scene, obterDuracaoCicloMs(scene) - 1).days).toEqual(
      DEMO_DAYS,
    );
    const { context } = createContext();
    expect(() => drawRetrospective(context, scene, 5000)).not.toThrow();
  });
});

describe("Cascata", () => {
  it("abre vazia e revela em ordem cronológica", () => {
    const scene = createCalendar(4);
    [20, 3, 11, 7].forEach((day, index) => {
      scene.photos[index].day = day;
    });
    const { stepDuration } = getTimeline(scene);
    const at = (step: number) => paint(scene, (step + 0.5) * stepDuration);
    expect(at(0).days).toEqual([]);
    expect(at(0).titleImage).toBeNull();
    expect([1, 2, 3, 4].map((step) => at(step).days)).toEqual([
      [3],
      [3, 7],
      [3, 7, 11],
      [3, 7, 11, 20],
    ]);
    expect([1, 2, 3, 4].map((step) => at(step).titleImage)).toEqual([
      1, 3, 2, 0,
    ]);
  });

  it("conta o vídeo a partir da entrada do dia", () => {
    const scene = createCalendar(3, {}, [2]);
    const { stepDuration } = getTimeline(scene);
    const { images } = paint(scene, stepDuration * 5);
    const start = images.find(({ image }) => image === 1)?.start ?? 0;
    expect(Math.abs(start - stepDuration * 2)).toBeLessThanOrEqual(100);
  });
});

describe("Pulsando", () => {
  it("alterna os dias e mostra no título um dia visível", () => {
    [2, 3, 6, 31].forEach((count) => {
      const scene = createCalendar(count, { calendarRhythm: "pulsando" });
      const { stepDuration } = getTimeline(scene);
      const first = paint(scene, stepDuration * 0.5);
      const second = paint(scene, stepDuration * 1.5);
      expect(first.days).not.toEqual(second.days);
      [first, second].forEach(({ days, titleImage }) => {
        expect(days.length).toBeGreaterThan(0);
        expect(days.length).toBeLessThan(count);
        expect(days).toContain((titleImage ?? -1) + 1);
      });
    });
  });

  it("pisca mesmo com um único dia", () => {
    const scene = createCalendar(1, { calendarRhythm: "pulsando" });
    const { stepDuration } = getTimeline(scene);
    expect(paint(scene, stepDuration * 0.5).days).toEqual([1]);
    expect(paint(scene, stepDuration * 1.5).days).toEqual([]);
  });
});

describe.each(RHYTHMS)("ritmo %s", (calendarRhythm) => {
  it("fecha com o mês inteiro firme por pelo menos 1 segundo", () => {
    for (const count of [1, 6, 31]) {
      for (const pace of PACES) {
        for (const duration of DURATIONS) {
          const scene = createCalendar(count, {
            calendarRhythm,
            pace,
            duration,
            coverPause: "nenhuma",
          });
          const end = obterDuracaoCicloMs(scene);
          [1, 500, 950].forEach((back) =>
            expect(paint(scene, end - back).days).toHaveLength(count),
          );
          expect(getSequence(scene)).toHaveLength(getTimeline(scene).steps);
        }
      }
    }
  });

  it("repete o mesmo desenho no mesmo instante", () => {
    const scene = createCalendar(9, { calendarRhythm }, [4]);
    [0, 1234, 7777, getFinalTime(scene)].forEach((time) =>
      expect(paint(scene, time)).toEqual(paint(scene, time)),
    );
    expect(getFrameKey(scene, 1000)).not.toBe(getFrameKey(scene, 1100));
  });

  it("fecha o título na capa escolhida", () => {
    const scene = createCalendar(5, { calendarRhythm, coverId: 2 });
    expect(paint(scene, getFinalTime(scene)).titleImage).toBe(1);
    const standard = createCalendar(5, { calendarRhythm });
    expect(paint(standard, getFinalTime(standard)).titleImage).toBe(4);
  });
});

describe("itens fora do mês", () => {
  it("ficam de fora sem quebrar a página", () => {
    const scene = createCalendar(3, {
      calendarMonth: toMonthIndex(2027, 1),
      coverId: 3,
    });
    scene.photos[2].day = null;
    expect(getCalendarDays(scene)).toHaveLength(2);
    expect(paint(scene, getFinalTime(scene)).titleImage).toBe(1);
  });
});
