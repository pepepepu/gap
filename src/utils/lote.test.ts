import { afterEach, describe, expect, it } from "vitest";
import { useRetrospectivaStore } from "../store/useRetrospectivaStore";
import { createFrames } from "../testes/cena";
import { getImportNotice, getItemSize, selectFiles } from "./lote";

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
    expect(selectFiles(files, [])).toEqual({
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
    );
    expect(accepted).toHaveLength(5);
    expect(excessVideos).toBe(2);
  });

  it("limita a 60 itens", () => {
    const items = Array.from({ length: 58 }, () => photo);
    const result = selectFiles(createFiles("image/png", 5), items);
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
    expect(getImportNotice(NO_EXCESS, NO_FAILURES)).toBeNull();
  });

  it("separa limite, vídeo e HEIC", () => {
    expect(
      getImportNotice(
        { excessItems: 0, excessVideos: 2 },
        { images: 0, heics: 1, videos: 1 },
      ),
    ).toBe(
      "O limite é de 8 vídeos: 2 ficaram de fora. 1 foto está em HEIC, que este navegador não abre. Envie em JPG ou use o Safari. 1 vídeo não pôde ser aberto. Tente MP4 (H.264).",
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
