import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useShallow } from "zustand/react/shallow";
import { SEPARATOR_CHARS } from "../constants/composicao";
import { selectVisibleQuantity, useLacunaStore } from "../store/useLacunaStore";
import { getImageSectionDimensions, getWords } from "../utils/composicao";

export const useCanvasDePrevia = () => {
  const composition = useLacunaStore(
    useShallow((state) => ({
      orientation: state.orientation,
      order: state.order,
      format: state.format,
      text: state.text,
      separator: state.separator,
      textSize: state.textSize,
      bgColor: state.bgColor,
      textColor: state.textColor,
      shape: state.shape,
      size: state.size,
      cutoutPositions: state.cutoutPositions,
      activeImage: state.isExporting ? state.exportImage : state.previewImage,
      actualQuantity: selectVisibleQuantity(state),
    })),
  );
  const { orientation, order, format, separator, text } = composition;

  const textRef = useRef<HTMLDivElement>(null);

  const { width: imgW, height: imgH } = getImageSectionDimensions(
    format,
    orientation,
  );
  const [prefix, suffix] = SEPARATOR_CHARS[separator];

  useEffect(() => {
    if (textRef.current) {
      gsap.fromTo(
        textRef.current,
        { scale: 1, opacity: 0.8 },
        { scale: 1, opacity: 1, duration: 0.4, ease: "back.out(1.5)" },
      );
    }
  }, [separator, format, orientation, order]);

  return {
    ...composition,
    textRef,
    words: getWords(text),
    imgW,
    imgH,
    prefix,
    suffix,
  };
};
