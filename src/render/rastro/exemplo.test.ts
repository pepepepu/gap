import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ANALYSIS_STEP,
  TRACE_SIZES,
  type TraceFormat,
} from "../../constants/rastro";
import { changeDetection, openExample } from "../../hooks/analiseDoRastro";
import { useRastroStore, type TraceClip } from "../../store/useRastroStore";
import type { ClipPlayer } from "../../utils/clipe";
import { getCoverArea, getTargetsAt, placeTargets } from "./alvos";
import {
  EXAMPLE_DURATION,
  EXAMPLE_FOCUS,
  EXAMPLE_MAP,
  EXAMPLE_SIZE,
} from "./exemplo";

const FORMATS: TraceFormat[] = ["9:16", "4:5", "1:1", "16:9"];
const SCENE = { sensitivity: 60, maxTargets: 12 };
const { getState } = useRastroStore;

const createPlayer = () => {
  const dispose = vi.fn();
  return { player: { dispose } as unknown as ClipPlayer, dispose };
};

const createMedia = () => {
  const { player, dispose } = createPlayer();
  return { media: { player, start: 0, length: 3.8 }, dispose };
};

describe("vídeo de exemplo do Rastro", () => {
  it("cobre o clipe inteiro com até 5 alvos", () => {
    const { samples, step } = EXAMPLE_MAP;
    expect(step).toBe(ANALYSIS_STEP);
    expect(samples.length * step).toBeCloseTo(EXAMPLE_DURATION, 5);
    samples.forEach(({ targets }) => {
      const ids = targets.map(({ id }) => id);
      expect(ids).toContain(1);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.length).toBeGreaterThanOrEqual(2);
      expect(ids.length).toBeLessThanOrEqual(5);
    });
  });

  it("segue cada alvo sem saltos", () => {
    const { samples } = EXAMPLE_MAP;
    samples.slice(1).forEach(({ targets }, index) =>
      targets.forEach((target) => {
        const last = samples[index].targets.find(({ id }) => id === target.id);
        if (!last) return;
        expect(Math.abs(target.x - last.x)).toBeLessThan(0.16);
        expect(Math.abs(target.y - last.y)).toBeLessThan(0.05);
      }),
    );
  });

  it("repete os mesmos alvos no mesmo instante", () => {
    [0, 777, 1900, EXAMPLE_DURATION - 1].forEach((time) =>
      expect(getTargetsAt(EXAMPLE_MAP, time)).toEqual(
        getTargetsAt(EXAMPLE_MAP, time),
      ),
    );
  });

  it.each(FORMATS)("mostra alvos o tempo todo em %s", (format) => {
    const page = TRACE_SIZES[format];
    const cover = getCoverArea(
      { ...EXAMPLE_SIZE, focusY: EXAMPLE_FOCUS[format] },
      page,
    );
    for (let time = 0; time < EXAMPLE_DURATION; time += 100) {
      const placed = placeTargets(EXAMPLE_MAP, time, SCENE, cover, page);
      expect(placed.map(({ id }) => id)).toContain(1);
    }
  });
});

describe("troca e liberação do exemplo", () => {
  afterEach(() => {
    getState().reset();
    vi.unstubAllGlobals();
  });

  it("abre já rastreado, mesmo sem conseguir carregar o vídeo", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const opening = openExample(new AbortController().signal);
    expect(getState().map).toBe(EXAMPLE_MAP);
    expect(getState().processing).toBeNull();
    await expect(opening).resolves.toBeUndefined();
    expect(getState().example).toBeNull();
    await changeDetection("alvo");
    await changeDetection("movimento");
    expect(getState().map).toBe(EXAMPLE_MAP);
  });

  it("libera o exemplo quando entra um vídeo próprio", () => {
    const { media, dispose } = createMedia();
    getState().setExample(media);
    const clip = { ...createMedia().media, dispose: vi.fn() };
    getState().setAnalysis(
      {
        detection: "movimento",
        targets: [],
        map: EXAMPLE_MAP,
        mediaColor: null,
        mediaPalette: [],
      },
      clip as unknown as TraceClip,
    );
    expect(dispose).toHaveBeenCalledOnce();
    expect(getState().example).toBeNull();

    const late = createMedia();
    getState().setExample(late.media);
    expect(late.dispose).toHaveBeenCalledOnce();
    expect(getState().example).toBeNull();
  });

  it("libera o exemplo ao sair do modo", () => {
    const { media, dispose } = createMedia();
    getState().setExample(media);
    getState().reset();
    expect(dispose).toHaveBeenCalledOnce();
    expect(getState().example).toBeNull();
  });
});
