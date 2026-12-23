import { type Composition } from "../constants/composicao";
import { createExportSource } from "../utils/imagem";
import { getWords } from "../utils/composicao";
import { drawComposition } from "./desenho";
import { loadFonts } from "./fontes";
import { getGeometry } from "./geometria";
import { createPhotoLayer, releasePhotoLayer } from "./impressao";

const EXPORT_SCALE = 3;

const toPngBlob = (canvas: HTMLCanvasElement): Promise<Blob> =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("Falha ao gerar o PNG")),
      "image/png",
    );
  });

const releaseCanvas = (canvas: HTMLCanvasElement | null) => {
  if (!canvas) return;
  canvas.width = 0;
  canvas.height = 0;
};

export const renderArt = async (
  composition: Composition,
  imageFile: Blob | null,
): Promise<Blob> => {
  const { font, format, orientation, order, text } = composition;
  const geometry = getGeometry(format, orientation, order);
  const canvas = document.createElement("canvas");
  const layer = createPhotoLayer();
  let source: HTMLCanvasElement | null = null;

  try {
    await loadFonts(font, getWords(text).join(" "));
    source = imageFile && (await createExportSource(imageFile));

    canvas.width = geometry.width * EXPORT_SCALE;
    canvas.height = geometry.height * EXPORT_SCALE;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas indisponível");

    context.scale(EXPORT_SCALE, EXPORT_SCALE);
    drawComposition(context, composition, geometry, source, layer);
    return await toPngBlob(canvas);
  } finally {
    releasePhotoLayer(layer);
    releaseCanvas(source);
    releaseCanvas(canvas);
  }
};
