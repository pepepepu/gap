import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { MAX_ITEMS, type IndexPhoto } from "../constants/indice";
import { countIndexPhotos, useIndiceStore } from "../store/useIndiceStore";
import { useLacunaStore } from "../store/useLacunaStore";
import { theme } from "../styles/theme";
import { isHeic } from "../utils/heic";
import { createPhotoSource, releaseCanvas } from "../utils/imagem";
import { getImportNotice } from "../utils/lote";
import { extractMainColor } from "../utils/paleta";

const PHOTO_SIZE = 1600;

const openPhoto = async (file: File): Promise<IndexPhoto> => {
  const source = await createPhotoSource(file, PHOTO_SIZE);
  const color = extractMainColor(source) ?? theme.colors.ink;
  return { name: file.name, source, color };
};

export const useImportacaoDoIndice = () => {
  const [progress, setProgress] = useState<string>();
  const inputRef = useRef<HTMLInputElement>(null);
  const targetRef = useRef<number | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const cancelImport = () => {
    controllerRef.current?.abort();
    useIndiceStore.getState().finishProcessing("importacao");
  };

  useEffect(() => () => controllerRef.current?.abort(), []);

  const importFiles = async (files: File[], target: number | null) => {
    const { getState } = useIndiceStore;
    if (!getState().startProcessing("importacao")) return;

    const { setNotice } = useLacunaStore.getState();
    const limit =
      target === null ? MAX_ITEMS - countIndexPhotos(getState()) : 1;
    const accepted = files.slice(0, limit);
    const failures = { images: 0, heics: 0, videos: 0 };
    const controller = new AbortController();
    const { signal } = controller;
    controllerRef.current = controller;

    setNotice(null);
    try {
      for (const [index, file] of accepted.entries()) {
        setProgress(`Foto · ${index + 1} de ${accepted.length}`);
        try {
          const photo = await openPhoto(file);
          if (signal.aborted) {
            releaseCanvas(photo.source);
            return;
          }
          if (target === null) getState().addPhoto(photo);
          else getState().setPhoto(target, photo);
        } catch {
          if (signal.aborted) return;
          if (isHeic(file)) failures.heics += 1;
          else failures.images += 1;
        }
      }
      const excess = {
        excessItems: files.length - accepted.length,
        excessVideos: 0,
      };
      setNotice(getImportNotice(excess, failures, MAX_ITEMS));
    } finally {
      if (!signal.aborted) getState().finishProcessing("importacao");
    }
  };

  const handleFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const files = [...(event.target.files ?? [])];
    event.target.value = "";
    if (files.length > 0) void importFiles(files, targetRef.current);
  };

  const openFilePicker = (target: number | null) => {
    const input = inputRef.current;
    if (!input) return;
    targetRef.current = target;
    input.multiple = target === null;
    input.click();
  };

  return { progress, inputRef, openFilePicker, handleFiles, cancelImport };
};
