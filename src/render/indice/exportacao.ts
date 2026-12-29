import {
  getPrefix,
  INDEX_SIZES,
  type IndexScene,
} from "../../constants/indice";
import { releaseCanvas } from "../../utils/imagem";
import { toPngBlob } from "../exportacao";
import { loadFonts } from "../fontes";
import { drawIndex, getIndexCaption } from "./index";

export const getIndexText = (scene: IndexScene) =>
  [
    scene.title,
    getIndexCaption(scene),
    ...scene.items.map(
      ({ text }, index) => `${getPrefix(scene.prefix, index)}${text}`,
    ),
  ].join("");

export const renderIndex = async (scene: IndexScene): Promise<Blob> => {
  const canvas = document.createElement("canvas");
  try {
    await loadFonts(scene.font, getIndexText(scene));
    const { width, height } = INDEX_SIZES[scene.format];
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas indisponível");
    drawIndex(context, scene);
    return await toPngBlob(canvas);
  } finally {
    releaseCanvas(canvas);
  }
};
