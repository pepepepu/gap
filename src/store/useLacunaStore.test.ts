import { beforeEach, describe, expect, it } from "vitest";
import { createComposition, pickComposition } from "../utils/composicao";
import { parseComposition } from "../utils/rascunho";
import {
  selectCanExport,
  selectShowsExample,
  useLacunaStore,
} from "./useLacunaStore";

const { getState } = useLacunaStore;
const createImage = () => ({
  previewSource: {} as HTMLCanvasElement,
  imageFile: new Blob(["foto"]),
  imageName: "foto.jpg",
  photoColors: [],
});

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
    getState().setImage(createImage());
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
      imageName: "foto.jpg",
      draftStatus: "saved",
    });
  });

  it("não substitui uma foto enviada durante a leitura", () => {
    const image = createImage();
    getState().setImage(image);
    getState().restoreDraft(createImage(), createComposition());
    expect(getState().imageFile).toBe(image.imageFile);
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
