import { beforeEach, describe, expect, it } from "vitest";
import { createComposition, pickComposition } from "../utils/composicao";
import { parseComposition } from "../utils/rascunho";
import {
  selectCanExport,
  selectClip,
  selectShowsExample,
  selectSource,
  useLacunaStore,
} from "./useLacunaStore";

const { getState } = useLacunaStore;
const createImage = () => ({
  previewSource: {} as HTMLCanvasElement,
  mediaFile: new Blob(["foto"]),
  mediaName: "foto.jpg",
  photoColors: [],
  clip: null,
});

const createPlayer = () => ({
  video: {} as HTMLVideoElement,
  frame: { width: 10 } as HTMLCanvasElement,
  dispose: () => undefined,
});
const createVideo = (duration = 40) => {
  const player = createPlayer();
  return {
    ...createImage(),
    previewSource: player.frame,
    mediaName: "video.mp4",
    clip: { player, duration, start: 0, length: Math.min(15, duration) },
  };
};

beforeEach(() => {
  getState().discardGallery();
  getState().setScreen("inicio");
  getState().setScreen("galeria");
});

describe("exemplo da Galeria", () => {
  it("aparece sem foto e bloqueia a exportação", () => {
    expect(selectShowsExample(getState())).toBe(true);
    expect(selectCanExport(getState())).toBe(false);
  });

  it("espera a leitura do rascunho antes de aparecer", () => {
    getState().setDraftStatus("checking");
    expect(selectShowsExample(getState())).toBe(false);
  });

  it("some com a foto e volta quando o rascunho é apagado", () => {
    getState().setMedia(createImage());
    expect(selectShowsExample(getState())).toBe(false);
    expect(selectCanExport(getState())).toBe(true);

    getState().setText("meu texto");
    getState().discardGallery();
    expect(selectShowsExample(getState())).toBe(true);
    expect(selectCanExport(getState())).toBe(false);
    expect(getState().text).toBe("");
  });
});

describe("rascunho da Galeria", () => {
  it("restaura foto e ajustes", () => {
    const composition = { ...createComposition(), text: "salvo", size: 90 };
    getState().restoreDraft(createImage(), composition);
    expect(getState()).toMatchObject({
      text: "salvo",
      size: 90,
      mediaName: "foto.jpg",
      draftStatus: "saved",
    });
  });

  it("não substitui uma foto enviada durante a leitura", () => {
    const image = createImage();
    getState().setMedia(image);
    getState().restoreDraft(createImage(), createComposition());
    expect(getState().mediaFile).toBe(image.mediaFile);
  });

  it("aceita ajustes válidos e recusa dados corrompidos", () => {
    const composition = createComposition();
    expect(parseComposition(structuredClone(composition))).toEqual(composition);
    expect(parseComposition(null)).toBeNull();
    expect(parseComposition({ ...composition, format: "4:3" })).toBeNull();
    expect(parseComposition({ ...composition, size: NaN })).toBeNull();
    expect(parseComposition({ ...composition, photoView: {} })).toBeNull();
    expect(
      parseComposition({ ...composition, cutoutPositions: [] }),
    ).toBeNull();
  });
});

it("não mistura os ajustes da Galeria com os do Live", () => {
  getState().setText("galeria");
  const gallery = pickComposition(getState());

  getState().setScreen("inicio");
  getState().setScreen("live");
  expect(getState().text).toBe("");
  getState().setText("live");
  getState().setFormat("16:9");

  getState().setScreen("inicio");
  getState().setScreen("galeria");
  expect(pickComposition(getState())).toEqual(gallery);

  getState().setScreen("inicio");
  getState().setScreen("live");
  expect(getState().text).toBe("live");
});

describe("vídeo no editor", () => {
  it("ajusta o trecho dentro do vídeo", () => {
    getState().setMedia(createVideo());
    getState().setTrim({ start: 38, length: 15 });
    expect(selectClip(getState())).toMatchObject({ start: 25, length: 15 });
  });

  it("fecha o player ao sair e só exporta depois de reabrir", () => {
    const video = createVideo();
    getState().setMedia(video);
    expect(selectCanExport(getState())).toBe(true);

    getState().setScreen("inicio");
    expect(getState().clip?.player).toBeNull();
    expect(getState().previewSource).toBeNull();
    expect(getState().mediaFile).toBe(video.mediaFile);

    getState().setScreen("galeria");
    expect(selectCanExport(getState())).toBe(false);
    expect(selectShowsExample(getState())).toBe(false);
    getState().resumeClip(video);
    expect(selectCanExport(getState())).toBe(true);
  });

  it("bloqueia a exportação durante o processamento", () => {
    getState().setMedia(createVideo());
    getState().setProcessing("video");
    expect(selectCanExport(getState())).toBe(false);
  });

  it("volta a tratar a mídia como foto ao trocar o arquivo", () => {
    getState().setMedia(createVideo());
    getState().setMedia(createImage());
    expect(selectClip(getState())).toBeNull();
  });

  it("aceita um clipe do Live sem misturar com o da Galeria", () => {
    getState().setMedia(createVideo(20));
    getState().setScreen("inicio");
    getState().setScreen("live");
    expect(selectClip(getState())).toBeNull();

    const { clip } = createVideo(9);
    useLacunaStore.setState({ liveClip: clip });
    getState().setTrim({ start: 2, length: 4 });
    expect(selectSource(getState())).toBe(clip.player.frame);
    expect(selectClip(getState())).toMatchObject({ start: 2, length: 4 });
    expect(getState().clip).toMatchObject({ start: 0, length: 15 });

    getState().setScreen("inicio");
    expect(getState().liveClip).toBeNull();
  });
});
