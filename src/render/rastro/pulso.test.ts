import { afterEach, describe, expect, it } from "vitest";
import type {
  PulseState,
  TraceMap,
  TraceMark,
  TraceScene,
} from "../../constants/rastro";
import { selectTraceScene, useRastroStore } from "../../store/useRastroStore";
import { createContext } from "../../testes/contexto";
import { getContrast } from "../../utils/cor";
import { createPalette } from "../../utils/paleta";
import { drawTrace } from "./index";
import { fitPulse, getMaxFlash, getPulseState } from "./pulso";

const INITIAL = useRastroStore.getState();

afterEach(() => useRastroStore.setState(INITIAL, true));

const getStates = (
  pulseInterval: number,
  pulseFlash: number,
  pulseStart: PulseState,
  frames: number,
) =>
  Array.from({ length: frames }, (_, index) =>
    getPulseState((index * 1000) / 30, {
      pulseInterval,
      pulseFlash,
      pulseStart,
    }),
  );

describe("estado do Pulso", () => {
  const pulse = {
    pulseInterval: 1500,
    pulseFlash: 400,
    pulseStart: "vazado",
  } as const;

  it("abre vazado e corta para o vídeo no instante exato", () => {
    expect(getPulseState(0, pulse)).toBe("vazado");
    expect(getPulseState(1099, pulse)).toBe("vazado");
    expect(getPulseState(1100, pulse)).toBe("video");
    expect(getPulseState(1499, pulse)).toBe("video");
    expect(getPulseState(1500, pulse)).toBe("vazado");
    expect(getPulseState(2600, pulse)).toBe("video");
  });

  it("não escorrega de quadro por arredondamento", () => {
    expect(getPulseState(1099.9999999, pulse)).toBe("video");
    expect(getPulseState(1500.0000001, pulse)).toBe("vazado");
  });

  it("inverte os papéis quando começa em vídeo", () => {
    const base = getStates(2000, 1000, "vazado", 450);
    const inverse = getStates(2000, 1000, "video", 450);
    base.forEach((state, index) => expect(inverse[index]).not.toBe(state));
    expect(inverse[0]).toBe("video");
  });

  it("mantém a proporção de quadros em cada ciclo de 30 por segundo", () => {
    const states = getStates(1500, 400, "vazado", 450);
    for (let cycle = 0; cycle < 10; cycle += 1) {
      const frames = states.slice(cycle * 45, cycle * 45 + 45);
      expect(frames.filter((state) => state === "video")).toHaveLength(12);
      expect(frames.indexOf("video")).toBe(33);
    }
  });
});

describe("limites do Pulso", () => {
  it("mantém a duração sempre abaixo do intervalo", () => {
    for (let interval = 500; interval <= 4000; interval += 100) {
      const fitted = fitPulse({ pulseInterval: interval, pulseFlash: 2000 });
      expect(fitted.pulseInterval).toBe(interval);
      expect(fitted.pulseFlash).toBe(getMaxFlash(interval));
      expect(fitted.pulseFlash).toBeLessThan(interval);
    }
  });

  it("respeita as faixas e os passos", () => {
    expect(fitPulse({ pulseInterval: 90, pulseFlash: 0 })).toEqual({
      pulseInterval: 500,
      pulseFlash: 100,
    });
    expect(fitPulse({ pulseInterval: 9000, pulseFlash: 740 })).toEqual({
      pulseInterval: 4000,
      pulseFlash: 700,
    });
  });

  it("ajusta a duração quando o intervalo diminui no painel", () => {
    const { updateSettings } = useRastroStore.getState();
    updateSettings({ pulseInterval: 2000 });
    updateSettings({ pulseFlash: 1000 });
    updateSettings({ pulseInterval: 700 });
    expect(useRastroStore.getState().pulseFlash).toBe(600);
  });
});

describe("desenho do Pulso", () => {
  const MAP: TraceMap = {
    step: 100,
    samples: [0, 6000].map((time) => ({
      time,
      targets: [0.2, 0.6].map((x, index) => ({
        id: index + 1,
        x,
        y: 0.4,
        w: 0.15,
        h: 0.1,
        area: 0.015,
        score: 1,
      })),
    })),
  };
  const SOURCE = {
    image: {} as CanvasImageSource,
    width: 1080,
    height: 1920,
  };

  const draw = (
    settings: Partial<TraceScene>,
    timeMs: number,
    clockMs?: number,
  ) => {
    const { context, texts } = createContext();
    const calls: unknown[][] = [];
    const recorded = new Proxy(context, {
      get: (target, key) => {
        const value: unknown = Reflect.get(target, key);
        if (typeof value !== "function") return value;
        return (...values: unknown[]) => {
          calls.push([key, target.fillStyle, target.strokeStyle, ...values]);
          return (value as (...args: unknown[]) => unknown)(...values);
        };
      },
      set: (target, key, value) => Reflect.set(target, key, value),
    });
    const scene = {
      ...selectTraceScene(INITIAL),
      background: "pulso",
      ...settings,
    } as TraceScene;
    drawTrace(recorded, SOURCE, { ...MAP, step: 6000 }, scene, timeMs, clockMs);
    return { calls, texts };
  };
  const count = (calls: unknown[][], name: string) =>
    calls.filter(([key]) => key === name).length;
  const getPage = (calls: unknown[][]) =>
    calls.find(
      ([key, , , x, y, width, height]) =>
        key === "fillRect" &&
        x === 0 &&
        y === 0 &&
        width === 1080 &&
        height === 1920,
    );

  it("cobre a página no papel e abre o vídeo inteiro no flash", () => {
    const paper = draw({ pulseColor: "#FFFFFF" }, 500).calls;
    const flash = draw({ pulseColor: "#FFFFFF" }, 1200).calls;
    expect(getPage(paper)?.[1]).toBe("#FFFFFF");
    expect(count(paper, "clip")).toBeGreaterThan(count(flash, "clip"));
    expect(getPage(flash)).toBeUndefined();
    expect(count(flash, "drawImage")).toBe(1);
  });

  it("mostra as conexões só no flash", () => {
    const settings = { hasLinks: true, mark: "blocos" } as const;
    expect(count(draw(settings, 500).calls, "stroke")).toBe(0);
    expect(count(draw(settings, 1200).calls, "stroke")).toBeGreaterThan(0);
    const cut = { ...settings, background: "vazado" } as const;
    expect(count(draw(cut, 500).calls, "stroke")).toBeGreaterThan(0);
  });

  it("segue o relógio do vídeo exportado para cortar", () => {
    expect(getPage(draw({}, 990, 1000).calls)).toBeUndefined();
    expect(getPage(draw({}, 1000, 999).calls)).toBeDefined();
  });

  it("mantém a ficha legível sobre qualquer papel", () => {
    ["#FFFFFF", "#F2F2EC", "#141416", "#00AEEF", "#FFD600", "#808080"].forEach(
      (pulseColor) => {
        const { calls } = draw({ pulseColor, mark: "mira" }, 500);
        const caption = calls.find(([key]) => key === "fillText");
        expect(
          getContrast(String(caption?.[1]), pulseColor),
        ).toBeGreaterThanOrEqual(4.5);
      },
    );
  });

  const PAPER = "#F2F2EC";
  const INK = "#141416";
  const PHASES: [string, Partial<TraceScene>, number][] = [
    ["Pulso vazado", { background: "pulso", pulseColor: PAPER }, 500],
    ["Pulso no flash", { background: "pulso", pulseColor: PAPER }, 1200],
    ["Vazado", { background: "vazado", paperColor: PAPER }, 500],
  ];
  const MARKS: TraceMark[] = [
    "barras",
    "colchetes",
    "mira",
    "indice",
    "palavra",
    "blocos",
  ];
  const getColors = (calls: unknown[][]) => {
    const painted = calls.flatMap(([key, fill, stroke]) => {
      if (key === "fillRect" || key === "fill" || key === "fillText") {
        return [fill];
      }
      return key === "stroke" ? [stroke] : [];
    });
    return new Set(painted);
  };

  describe.each(PHASES)("cor das marcas em %s", (_, settings, time) => {
    it.each(MARKS)("usa só a cor escolhida em %s", (mark) => {
      ["#F5C400", "#00AEEF"].forEach((markColor) => {
        const { calls } = draw(
          { ...settings, mark, markColor, hasCaption: false, hasLinks: true },
          time,
        );
        const colors = getColors(calls);
        expect(colors).toContain(markColor);
        [markColor, PAPER, INK].forEach((color) => colors.delete(color));
        expect([...colors]).toEqual([]);
      });
    });

    it("desenha cada marca uma única vez, sem contorno nem sombra", () => {
      const { calls } = draw(
        { ...settings, mark: "mira", hasCaption: false },
        time,
      );
      const marks = calls.filter(
        ([key, , , , , width]) => key === "fillRect" && width === 28,
      );
      expect(marks).toHaveLength(2);
      marks.forEach(([, color]) => expect(color).toBe("#F5C400"));
    });
  });

  it("escreve em grafite sobre a etiqueta amarela e em claro sobre a escura", () => {
    PHASES.forEach(([, settings, time]) => {
      const getText = (markColor: string) =>
        draw(
          { ...settings, mark: "indice", markColor, hasCaption: false },
          time,
        ).calls.find(([key]) => key === "fillText")?.[1];
      expect(getText("#F5C400")).toBe(INK);
      expect(getText(INK)).toBe("#FAFAF7");
    });
  });

  it("não troca a cor sorteada nem a da mídia entre as fases", () => {
    (["aleatorio", "midia"] as const).forEach((markColorMode) => {
      const [paper, flash] = [500, 1200].map((time) =>
        draw(
          {
            markColorMode,
            mediaColor: "#9AB3C5",
            pulseColor: "#F5C400",
            mark: "mira",
            hasCaption: false,
          },
          time,
        )
          .calls.filter(
            ([key, , , , , width]) => key === "fillRect" && width === 28,
          )
          .map(([, color]) => color),
      );
      expect(paper).toEqual(flash);
      if (markColorMode === "midia") expect(paper[0]).toBe("#9AB3C5");
    });
  });
});

describe("cores da mídia", () => {
  const createPixels = (tones: [number[], number][]) =>
    Uint8ClampedArray.from(
      tones.flatMap(([color, count]) =>
        Array.from({ length: count }, () => [...color, 255]).flat(),
      ),
    );

  it("traz a predominante primeiro e as secundárias sem repetir", () => {
    const palette = createPalette(
      createPixels([
        [[96, 150, 214], 600],
        [[238, 238, 240], 250],
        [[240, 40, 40], 100],
        [[24, 24, 26], 50],
      ]),
    );
    expect(palette[0]).toBe("#6096D6");
    expect(palette).toHaveLength(4);
    expect(new Set(palette).size).toBe(4);
    expect(palette).toContain("#F02828");
  });

  it("aplica a cor escolhida só ao Pulso", () => {
    const { updateSettings } = useRastroStore.getState();
    updateSettings({ background: "pulso", pulseColor: "#6096D6" });
    const { pulseColor, paperColor } = useRastroStore.getState();
    expect(pulseColor).toBe("#6096D6");
    expect(paperColor).toBe(INITIAL.paperColor);
  });
});
