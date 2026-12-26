import { useEffect, useRef, useState, type ChangeEvent } from "react";
import type { RetrospectivePhoto } from "../constants/retrospectiva";
import { useLacunaStore } from "../store/useLacunaStore";
import { useRetrospectivaStore } from "../store/useRetrospectivaStore";
import { theme } from "../styles/theme";
import { createPhotoSource, releaseCanvas } from "../utils/imagem";
import { getAverageColor } from "../utils/paleta";

const BACKGROUND_SIZE = 1200;

const getColor = (source: HTMLCanvasElement) =>
  getAverageColor(source) ?? theme.colors.background;

export const useImagemDeFundo = () => {
  const [isLoading, setIsLoading] = useState(false);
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
    setIsLoading(false);
  };

  const loadImage = async (file: File) => {
    const currentLoad = ++loadId.current;
    const { setNotice } = useLacunaStore.getState();
    setNotice(null);
    setIsLoading(true);

    try {
      const source = await createPhotoSource(file, BACKGROUND_SIZE);
      if (currentLoad !== loadId.current) {
        releaseCanvas(source);
        return;
      }
      useRetrospectivaStore
        .getState()
        .setBackground({ source, color: getColor(source), photoId: null });
    } catch {
      if (currentLoad !== loadId.current) return;
      setNotice("Não foi possível abrir a imagem de fundo.");
    }
    setIsLoading(false);
  };

  return {
    isLoading,
    inputRef,
    openFilePicker: () => inputRef.current?.click(),
    handleFile: (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (file) void loadImage(file);
    },
    choosePhoto: ({ id, source }: RetrospectivePhoto) => {
      cancelLoad();
      useRetrospectivaStore
        .getState()
        .setBackground({ source, color: getColor(source), photoId: id });
    },
    removeBackground: () => {
      cancelLoad();
      useRetrospectivaStore.getState().setBackground(null);
    },
  };
};
