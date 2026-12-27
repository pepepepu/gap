import { useEffect, useRef, type ChangeEvent } from "react";
import type { RetrospectivePhoto } from "../constants/retrospectiva";
import { useLacunaStore } from "../store/useLacunaStore";
import { useRetrospectivaStore } from "../store/useRetrospectivaStore";
import { theme } from "../styles/theme";
import { isHeic } from "../utils/heic";
import { createPhotoSource, releaseCanvas } from "../utils/imagem";
import { getAverageColor } from "../utils/paleta";

const BACKGROUND_SIZE = 1200;

const getColor = (source: HTMLCanvasElement) =>
  getAverageColor(source) ?? theme.colors.background;

export const useImagemDeFundo = () => {
  const inputRef = useRef<HTMLInputElement>(null);
  const loadId = useRef(0);

  useEffect(
    () => () => {
      loadId.current += 1;
    },
    [],
  );

  const cancelLoad = () => {
    loadId.current += 1;
    useRetrospectivaStore.getState().finishProcessing("fundo");
  };

  const loadImage = async (file: File) => {
    const { startProcessing, finishProcessing, setBackground } =
      useRetrospectivaStore.getState();
    const { setNotice } = useLacunaStore.getState();
    if (!startProcessing("fundo")) return;

    const currentLoad = ++loadId.current;
    const isCurrent = () => currentLoad === loadId.current;
    setNotice(null);

    try {
      const source = await createPhotoSource(file, BACKGROUND_SIZE);
      if (isCurrent()) {
        setBackground({ source, color: getColor(source), photoId: null });
      } else {
        releaseCanvas(source);
      }
    } catch {
      if (isCurrent()) {
        setNotice(
          isHeic(file)
            ? "A imagem está em HEIC, que este navegador não abre. Envie em JPG ou use o Safari."
            : "Não foi possível abrir a imagem de fundo.",
        );
      }
    } finally {
      if (isCurrent()) finishProcessing("fundo");
    }
  };

  return {
    inputRef,
    openFilePicker: () => inputRef.current?.click(),
    handleFile: (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (file) void loadImage(file);
    },
    cancelLoad,
    choosePhoto: ({ id, source }: RetrospectivePhoto) => {
      useRetrospectivaStore
        .getState()
        .setBackground({ source, color: getColor(source), photoId: id });
    },
    removeBackground: () =>
      useRetrospectivaStore.getState().setBackground(null),
  };
};
