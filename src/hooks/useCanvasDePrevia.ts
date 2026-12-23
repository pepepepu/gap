import { useShallow } from "zustand/react/shallow";
import { SEPARATOR_CHARS } from "../constants/composicao";
import { selectComposition, useLacunaStore } from "../store/useLacunaStore";
import { getImageSectionDimensions, getWords } from "../utils/composicao";

export const useCanvasDePrevia = () => {
  const composition = useLacunaStore(useShallow(selectComposition));
  const exportImage = useLacunaStore((state) => state.exportImage);
  const { format, orientation, separator, text } = composition;

  const { width: imgW, height: imgH } = getImageSectionDimensions(
    format,
    orientation,
  );
  const [prefix, suffix] = SEPARATOR_CHARS[separator];

  return {
    ...composition,
    exportImage,
    words: getWords(text),
    imgW,
    imgH,
    prefix,
    suffix,
  };
};
