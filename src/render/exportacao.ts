import { type Composition } from "../constants/composicao";
import { createExportSource, releaseCanvas } from "../utils/imagem";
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

export const renderArt = async (
  composition: Composition,
  photo: Blob | HTMLCanvasElement | null,
): Promise<Blob> => {
  const { font, format, orientation, order, text } = composition;
  const geometry = getGeometry(format, orientation, order);
  const canvas = document.createElement("canvas");
  const layer = createPhotoLayer();
  let source: HTMLCanvasElement | null = null;

  try {
    await loadFonts(font, getWords(text).join(" "));
    source = photo instanceof Blob ? await createExportSource(photo) : photo;

    canvas.width = geometry.width * EXPORT_SCALE;
    canvas.height = geometry.height * EXPORT_SCALE;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas indisponível");

    context.scale(EXPORT_SCALE, EXPORT_SCALE);
    drawComposition(context, composition, geometry, source, layer);
    return await toPngBlob(canvas);
  } finally {
    releasePhotoLayer(layer);
    if (source) releaseCanvas(source);
    releaseCanvas(canvas);
  }
};
