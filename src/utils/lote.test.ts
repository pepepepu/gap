import { afterEach, describe, expect, it, vi } from "vitest";
import { useRetrospectivaStore } from "../store/useRetrospectivaStore";
import { createFrames } from "../testes/cena";
import { MIN_CALENDAR_MONTH, toMonthIndex } from "../constants/calendario";
import { MAX_PHOTOS } from "../constants/retrospectiva";
import {
  getImportNotice,
  getItemLimit,
  getItemSize,
  getMediaHint,
  selectFiles,
} from "./lote";

const createFiles = (type: string, count: number) =>
  Array.from(
    { length: count },
    (_, index) => new File(["x"], `${index}.${type.split("/")[1]}`, { type }),
  );
const photo = { frames: null };
const video = { frames: createFrames(1) };
const NO_FAILURES = { images: 0, heics: 0, videos: 0 };
const NO_EXCESS = { excessItems: 0, excessVideos: 0 };

describe("limites do lote", () => {
  it("aceita fotos e vídeos misturados na ordem enviada", () => {
    const files = [
      ...createFiles("image/jpeg", 2),
      ...createFiles("video/mp4", 2),
    ];
    expect(selectFiles(files, [], MAX_PHOTOS)).toEqual({
      accepted: files,
      ...NO_EXCESS,
    });
  });

  it("limita a 8 vídeos somando os que já estão no lote", () => {
    const files = [
      ...createFiles("video/mp4", 4),
      ...createFiles("image/png", 3),
    ];
    const { accepted, excessVideos } = selectFiles(
      files,
      Array.from({ length: 6 }, () => video),
      MAX_PHOTOS,
    );
    expect(accepted).toHaveLength(5);
    expect(excessVideos).toBe(2);
  });

  it("limita a 60 itens", () => {
    const items = Array.from({ length: 58 }, () => photo);
    const result = selectFiles(createFiles("image/png", 5), items, MAX_PHOTOS);
    expect(result.accepted).toHaveLength(2);
    expect(result.excessItems).toBe(3);
  });

  it("reduz as medidas conforme o lote cresce", () => {
    const photos = (count: number) =>
      Array.from({ length: count }, () => photo);
    expect(getItemSize(photos(29), "photo")).toBe(1200);
    expect(getItemSize(photos(59), "photo")).toBe(900);
    expect(getItemSize([], "video")).toBe(720);
    expect(getItemSize([...photos(20), video, video], "video")).toBe(540);
    expect(getItemSize([...photos(50), video, video], "video")).toBe(432);
  });
});

describe("avisos da importação", () => {
  it("fica em silêncio quando tudo dá certo", () => {
    expect(getImportNotice(NO_EXCESS, NO_FAILURES, MAX_PHOTOS)).toBeNull();
  });

  it("separa limite, vídeo e HEIC", () => {
    expect(
      getImportNotice(
        { excessItems: 0, excessVideos: 2 },
        { images: 0, heics: 1, videos: 1 },
        MAX_PHOTOS,
      ),
    ).toBe(
      "O limite é de 8 vídeos: 2 ficaram de fora. 1 foto está em HEIC, que este navegador não abre. Envie em JPG ou use o Safari. 1 vídeo não pôde ser aberto. Tente MP4 (H.264).",
    );
  });
});

describe.each([
  ["fevereiro de 2027", toMonthIndex(2027, 1), 28],
  ["fevereiro de 2028", toMonthIndex(2028, 1), 29],
  ["abril de 2027", toMonthIndex(2027, 3), 30],
  ["janeiro de 2027", MIN_CALENDAR_MONTH, 31],
])("limite do Calendário em %s", (_, calendarMonth, days) => {
  const { getState } = useRetrospectivaStore;
  const limits = { model: "calendar", calendarMonth } as const;

  afterEach(() => {
    vi.useRealTimers();
    getState().setModel("single");
    getState().reset();
  });

  it("mostra os dias do mês no texto", () => {
    expect(getMediaHint(limits)).toBe(
      `Até ${days} fotos e vídeos (no máximo 8 vídeos). De cada vídeo entram até 2,5s, sem som, no trecho que você escolher. Cada item preenche um dia do mês.`,
    );
  });

  it("aceita um item por dia e avisa o excesso", () => {
    const { accepted, ...excess } = selectFiles(
      createFiles("image/png", days + 2),
      [],
      getItemLimit(limits),
    );
    expect(accepted).toHaveLength(days);
    expect(getImportNotice(excess, NO_FAILURES, days)).toBe(
      `O limite é de ${days} itens: 2 ficaram de fora.`,
    );
    const crowded = Array.from({ length: 31 }, () => photo);
    expect(
      selectFiles(createFiles("image/png", 3), crowded, days).accepted,
    ).toHaveLength(0);
  });

  it("vale também na entrada de cada item", () => {
    vi.useFakeTimers({ now: new Date(2028, 11, 1) });
    getState().setModel("calendar");
    getState().setCalendarMonth(calendarMonth);
    getState().startProcessing("importacao");
    for (let index = 0; index < 35; index += 1) {
      getState().addPhoto({
        name: `${index}.png`,
        lastModified: 0,
        source: createFrames(1)[0],
        frames: null,
        clip: null,
        color: "#141416",
      });
    }
    getState().placePhotos();
    getState().finishProcessing("importacao");
    expect(getState().photos.map(({ day }) => day)).toEqual(
      Array.from({ length: days }, (__, index) => index + 1),
    );
  });
});

describe("limite dos outros modelos", () => {
  it.each(["single", "grid"] as const)("segue em 60 itens em %s", (model) => {
    const limits = { model, calendarMonth: toMonthIndex(2027, 1) };
    expect(getItemLimit(limits)).toBe(60);
    expect(getMediaHint(limits)).toBe(
      "Até 60 fotos e vídeos (no máximo 8 vídeos). De cada vídeo entram até 2,5s, sem som, no trecho que você escolher. O último item vira a capa final.",
    );
  });
});

describe("liberação dos quadros", () => {
  const { getState } = useRetrospectivaStore;
  const addVideo = () => {
    const frames = createFrames(25);
    frames.forEach((frame) =>
      Object.assign(frame, { width: 720, height: 405 }),
    );
    getState().addPhoto({
      name: "video.mp4",
      lastModified: 0,
      source: frames[12],
      frames,
      clip: null,
      color: "#141416",
    });
    return frames;
  };
  const isReleased = (frames: HTMLCanvasElement[]) =>
    frames.every(({ width, height }) => width === 0 && height === 0);

  afterEach(() => getState().reset());

  it("libera ao remover, limpar e sair", () => {
    getState().startProcessing("importacao");
    const batch = [addVideo(), addVideo(), addVideo()];
    getState().finishProcessing("importacao");
    expect(batch.some(isReleased)).toBe(false);

    getState().removePhoto(getState().photos[0].id);
    expect(batch.map(isReleased)).toEqual([true, false, false]);
    getState().clearPhotos();
    expect(batch.every(isReleased)).toBe(true);

    getState().startProcessing("importacao");
    const last = addVideo();
    getState().reset();
    expect(isReleased(last)).toBe(true);
  });

  it("libera um vídeo que chega depois do cancelamento", () => {
    expect(isReleased(addVideo())).toBe(true);
    expect(getState().photos).toHaveLength(0);
  });
});
