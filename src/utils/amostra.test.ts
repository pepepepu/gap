import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clampTrim } from "../constants/clipe";
import { SAMPLE_LIMITS } from "../constants/retrospectiva";
import { useRetrospectivaStore } from "../store/useRetrospectivaStore";
import {
  createFakeDocument,
  getFrameTimes,
  type FakeVideo,
} from "../testes/video";
import { createVideoSample, sampleFrames } from "./amostra";
import { openPlayer } from "./clipe";
import { findTrimTarget, moveEnd, moveStart, moveWindow } from "./trilha";
import { createScrubber } from "./varredura";

const { getState } = useRetrospectivaStore;
const file = new Blob(["video"]);
const { signal } = new AbortController();
let fake: ReturnType<typeof createFakeDocument>;
let urls: Set<string>;

beforeEach(() => {
  fake = createFakeDocument();
  urls = new Set();
  vi.stubGlobal("document", fake.document);
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("HTMLMediaElement", { HAVE_METADATA: 1, HAVE_CURRENT_DATA: 2 });
  vi.spyOn(URL, "createObjectURL").mockImplementation(() => {
    const url = `blob:${urls.size}-${fake.videos.length}`;
    urls.add(url);
    return url;
  });
  vi.spyOn(URL, "revokeObjectURL").mockImplementation((url) => {
    urls.delete(url);
  });
});

afterEach(() => {
  getState().reset();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const addVideo = async () => {
  const sample = await createVideoSample(file, 720, signal);
  getState().startProcessing("importacao");
  getState().addPhoto({
    name: "video.mp4",
    lastModified: 0,
    ...sample,
    color: "#111111",
  });
  getState().finishProcessing("importacao");
  return getState().photos[getState().photos.length - 1];
};

const createReplacement = async (start: number, length: number) => {
  const { player } = await openPlayer(file, signal);
  const trim = { start, length };
  const sample = await sampleFrames(player, trim, 720, signal);
  player.dispose();
  return { ...sample, trim, color: "#222222", averageColor: "#333333" };
};

describe("limites do trecho na Retrospectiva", () => {
  it("fica entre 0,5 e 2,5 segundos", () => {
    expect(
      moveEnd(40, { start: 10, length: 2 }, 30, SAMPLE_LIMITS),
    ).toMatchObject({ start: 27.5, length: 2.5 });
    expect(
      moveEnd(40, { start: 10, length: 2 }, 0, SAMPLE_LIMITS),
    ).toMatchObject({ start: 10, length: 0.5 });
    expect(
      moveStart(40, { start: 10, length: 2 }, 4, SAMPLE_LIMITS),
    ).toMatchObject({ start: 4, length: 2.5 });
    expect(
      moveWindow(40, { start: 10, length: 2 }, 90, SAMPLE_LIMITS),
    ).toMatchObject({ start: 38, length: 2 });
  });

  it("usa inteiro um vídeo menor que o mínimo", () => {
    expect(clampTrim(0.3, { start: 1, length: 2.5 }, SAMPLE_LIMITS)).toEqual({
      start: 0,
      length: 0.3,
    });
  });

  it("dá prioridade à janela quando ela é estreita", () => {
    const trim = { start: 20, length: 2.5 };
    const find = (position: number) =>
      findTrimTarget(position, 260, 40, trim, 28);
    expect(find(138)).toBe("janela");
    expect(find(126)).toBe("janela");
    expect(find(118)).toBe("inicio");
    expect(find(160)).toBe("fim");
    expect(find(30)).toBeNull();
  });
});

describe("amostragem do trecho", () => {
  it("começa nos primeiros 2,5 segundos e fecha o arquivo", async () => {
    const { clip, frames } = await createVideoSample(file, 720, signal);
    expect(clip).toEqual({ file, duration: 40, start: 0, length: 2.5 });
    expect(frames).toHaveLength(25);
    expect(urls.size).toBe(0);
    expect(fake.videos.every(({ isRemoved }) => isRemoved)).toBe(true);
  });

  it("lê sempre os mesmos quadros do intervalo escolhido", async () => {
    const first = await createReplacement(12, 2);
    const second = await createReplacement(12, 2);
    const times = getFrameTimes(first.frames);
    expect(times).toHaveLength(20);
    expect(times[0]).toBeCloseTo(12.05, 6);
    expect(times.at(-1)).toBeCloseTo(13.95, 6);
    expect(getFrameTimes(second.frames)).toEqual(times);
  });

  it("libera quadros, vídeo e endereço ao cancelar", async () => {
    const controller = new AbortController();
    const sample = createVideoSample(file, 720, controller.signal);
    while (fake.canvases.length < 6) await Promise.resolve();
    controller.abort();
    await expect(sample).rejects.toThrow();
    expect(fake.canvases.every(({ width }) => width === 0)).toBe(true);
    expect(urls.size).toBe(0);
    expect(fake.videos[0].isRemoved).toBe(true);
  });
});

describe("troca do trecho", () => {
  const replace = async (id: number) => {
    const sample = await createReplacement(20, 1.5);
    getState().startProcessing("trecho");
    getState().replaceSample(id, sample);
    getState().finishProcessing("trecho");
    return sample;
  };

  it("lembra o intervalo e libera os quadros antigos", async () => {
    const previous = await addVideo();
    const sample = await replace(previous.id);
    const [photo] = getState().photos;
    expect(photo).toMatchObject({ color: "#222222", originalColor: "#222222" });
    expect(photo.clip).toEqual({ file, duration: 40, start: 20, length: 1.5 });
    expect(photo.frames).toBe(sample.frames);
    expect(photo.source).toBe(sample.source);
    expect(previous.frames?.every(({ width }) => width === 0)).toBe(true);
    expect(sample.frames.every(({ width }) => width > 0)).toBe(true);
  });

  it("preserva a cor escolhida à mão e atualiza a original", async () => {
    const { id } = await addVideo();
    getState().setPhotoColor(id, "#ABCDEF");
    await replace(id);
    expect(getState().photos[0]).toMatchObject({
      color: "#ABCDEF",
      originalColor: "#222222",
    });
  });

  it("atualiza o fundo que usa o mesmo vídeo", async () => {
    const { id, source } = await addVideo();
    getState().setBackground({ source, color: "#111111", photoId: id });
    const sample = await replace(id);
    expect(getState().background).toEqual({
      source: sample.source,
      color: "#333333",
      photoId: id,
    });
  });

  it("descarta uma amostra que chega depois do cancelamento", async () => {
    const { id, frames } = await addVideo();
    const sample = await createReplacement(20, 1.5);
    getState().replaceSample(id, sample);
    expect(getState().photos[0].frames).toBe(frames);
    expect(sample.frames.every(({ width }) => width === 0)).toBe(true);
  });
});

describe("prévia durante o arraste", () => {
  it("pula pedidos intermediários e termina no último", async () => {
    const { player } = await openPlayer(file, signal);
    const video = player.video as unknown as FakeVideo;
    const shown: number[] = [];
    const scrubber = createScrubber(player, () =>
      shown.push(video.currentTime),
    );
    [5, 6, 7, 8, 9].forEach(scrubber.seek);
    await flush();
    expect(video.seeks).toEqual([5, 9]);
    expect(shown).toEqual([5, 9]);

    scrubber.seek(12);
    scrubber.stop();
    await flush();
    expect(shown).toEqual([5, 9]);

    scrubber.dispose();
    player.dispose();
    expect(urls.size).toBe(0);
  });
});
