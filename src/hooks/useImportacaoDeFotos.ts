import { useEffect, useRef, useState, type ChangeEvent } from "react";
import type { RetrospectivePhoto } from "../constants/retrospectiva";
import { useLacunaStore } from "../store/useLacunaStore";
import { useRetrospectivaStore } from "../store/useRetrospectivaStore";
import { theme } from "../styles/theme";
import { createVideoSample } from "../utils/amostra";
import { isVideoFile } from "../utils/clipe";
import { isHeic } from "../utils/heic";
import { extractMainColor } from "../utils/paleta";
import { createPhotoSource, releaseCanvas } from "../utils/imagem";
import {
  getCalendarNotice,
  getImportNotice,
  getItemSize,
  selectFiles,
  type ImportFailures,
} from "../utils/lote";

interface ImportProgress {
  current: number;
  total: number;
  isVideo: boolean;
}

const openFile = async (
  file: File,
  items: RetrospectivePhoto[],
  signal: AbortSignal,
) => {
  if (isVideoFile(file)) {
    return createVideoSample(file, getItemSize(items, "video"), signal);
  }
  const source = await createPhotoSource(file, getItemSize(items, "photo"));
  return { source, frames: null, clip: null };
};

const countFailure = (failures: ImportFailures, file: File) => {
  if (isVideoFile(file)) failures.videos += 1;
  else if (isHeic(file)) failures.heics += 1;
  else failures.images += 1;
};

export const useImportacaoDeFotos = () => {
  const [progress, setProgress] = useState<ImportProgress | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const cancelImport = () => {
    controllerRef.current?.abort();
    setProgress(null);
    const { placePhotos, finishProcessing } = useRetrospectivaStore.getState();
    placePhotos();
    finishProcessing("importacao");
  };

  useEffect(() => () => controllerRef.current?.abort(), []);

  const importFiles = async (files: File[]) => {
    const { getState } = useRetrospectivaStore;
    if (!getState().startProcessing("importacao")) return;

    const { setNotice } = useLacunaStore.getState();
    const { accepted, ...excess } = selectFiles(files, getState().photos);
    const failures: ImportFailures = { images: 0, heics: 0, videos: 0 };
    const controller = new AbortController();
    const { signal } = controller;
    controllerRef.current = controller;

    setNotice(null);
    try {
      for (const [index, file] of accepted.entries()) {
        setProgress({
          current: index + 1,
          total: accepted.length,
          isVideo: isVideoFile(file),
        });
        try {
          const media = await openFile(file, getState().photos, signal);
          if (signal.aborted) {
            [media.source, ...(media.frames ?? [])].forEach(releaseCanvas);
            return;
          }
          getState().addPhoto({
            name: file.name,
            ...media,
            lastModified: file.lastModified,
            color: extractMainColor(media.source) ?? theme.colors.ink,
          });
        } catch {
          if (signal.aborted) return;
          countFailure(failures, file);
        }
      }
      getState().placePhotos();
      setNotice(
        [getImportNotice(excess, failures), getCalendarNotice(getState())]
          .filter(Boolean)
          .join(" ") || null,
      );
    } finally {
      if (!signal.aborted) {
        setProgress(null);
        getState().finishProcessing("importacao");
      }
    }
  };

  const handleFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const files = [...(event.target.files ?? [])];
    event.target.value = "";
    if (files.length > 0) void importFiles(files);
  };

  return {
    progress,
    inputRef,
    openFilePicker: () => inputRef.current?.click(),
    handleFiles,
    cancelImport,
  };
};
