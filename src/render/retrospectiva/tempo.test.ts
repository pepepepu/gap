import { describe, expect, it } from "vitest";
import {
  MAX_PHOTOS,
  PAUSE_DURATION,
  type CoverPause,
  type Pace,
  type PhotoOrder,
  type RetrospectiveScene,
  type VideoDuration,
} from "../../constants/retrospectiva";
import { createScene } from "../../testes/cena";
import {
  getCoverIndex,
  getFinalTime,
  getSequence,
  getStep,
  getTimeline,
  obterDuracaoCicloMs,
} from "./tempo";

const DURATIONS: VideoDuration[] = ["10", "15", "20"];
const PACES: Pace[] = ["lento", "medio", "rapido"];
const PAUSES: CoverPause[] = ["nenhuma", "curta", "padrao", "longa"];
const ORDERS: PhotoOrder[] = ["sequencia", "aleatoria", "vaievolta"];
const COUNTS = [1, 2, 3, 7, 24, 59, MAX_PHOTOS];

const forEachTiming = (
  run: (settings: Partial<RetrospectiveScene>, photos: number) => void,
) =>
  DURATIONS.forEach((duration) =>
    PACES.forEach((pace) =>
      PAUSES.forEach((coverPause) =>
        COUNTS.forEach((photos) => run({ duration, pace, coverPause }, photos)),
      ),
    ),
  );

describe("duração", () => {
  it.each(DURATIONS)("fecha o ciclo em exatamente %s s", (duration) => {
    expect(obterDuracaoCicloMs(createScene(8, { duration }))).toBe(
      Number(duration) * 1000,
    );
  });

  it("soma cortes e pausa da capa sem sobrar nem faltar tempo", () => {
    (["single", "grid"] as const).forEach((model) =>
      (["cascata", "pulso"] as const).forEach((choreography) =>
        forEachTiming((settings, photos) => {
          const scene = createScene(photos, {
            model,
            choreography,
            ...settings,
          });
          const { steps, stepDuration } = getTimeline(scene);
          expect(
            steps * stepDuration + PAUSE_DURATION[scene.coverPause],
          ).toBeCloseTo(obterDuracaoCicloMs(scene), 6);
        }),
      ),
    );
  });

  it("segura o último corte durante a pausa e reinicia no ciclo seguinte", () => {
    const scene = createScene(8, { coverPause: "longa" });
    const { steps } = getTimeline(scene);
    const cycle = obterDuracaoCicloMs(scene);
    expect(getStep(scene, 0)).toBe(0);
    expect(getStep(scene, getFinalTime(scene))).toBe(steps - 1);
    expect(getStep(scene, cycle - 1)).toBe(steps - 1);
    expect(getStep(scene, cycle)).toBe(0);
  });
});

describe("ordem", () => {
  it("segue a sequência enviada e fecha na capa escolhida", () => {
    const scene = createScene(6, { coverId: 3 });
    const sequence = getSequence(scene);
    expect(getCoverIndex(scene)).toBe(2);
    expect(sequence.slice(-6)).toEqual([0, 1, 3, 4, 5, 2]);
  });

  it("repete a ordem aleatória com a mesma semente e muda com outra", () => {
    const getOrder = (seed: number) =>
      getSequence(createScene(24, { order: "aleatoria", seed }));
    expect(getOrder(7)).toEqual(getOrder(7));
    expect(getOrder(7)).not.toEqual(getOrder(8));
  });

  it("vai e volta sem saltar fotos quando há tempo para as duas passagens", () => {
    const sequence = getSequence(createScene(5, { order: "vaievolta" }));
    sequence
      .slice(1)
      .forEach((image, index) =>
        expect(Math.abs(image - sequence[index])).toBe(1),
      );
  });
});

describe("vão único", () => {
  it.each(ORDERS)(
    "mostra toda foto ao menos uma vez e termina na capa em ordem %s",
    (order) => {
      forEachTiming((settings, photos) => {
        const covers = [1, Math.ceil(photos / 2), photos];
        covers.forEach((coverId) => {
          const scene = createScene(photos, { ...settings, order, coverId });
          const sequence = getSequence(scene);
          expect(sequence).toHaveLength(getTimeline(scene).steps);
          expect(new Set(sequence).size).toBe(photos);
          expect(sequence.at(-1)).toBe(coverId - 1);
        });
      });
    },
  );
});
