import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { MAX_PHOTOS } from "../constants/retrospectiva";
import { useLacunaStore } from "../store/useLacunaStore";
import { useRetrospectivaStore } from "../store/useRetrospectivaStore";
import { theme } from "../styles/theme";
import { isHeic } from "../utils/heic";
import { extractMainColor } from "../utils/paleta";
import { createPhotoSource, releaseCanvas } from "../utils/imagem";

const PHOTO_SIZE = 1200;
const REDUCED_PHOTO_SIZE = 900;
const FULL_SIZE_PHOTOS = 30;

interface ImportProgress {
  current: number;
  total: number;
}

const getMessage = (excess: number, failures: number, heicFailures: number) => {
  const messages: string[] = [];
  if (excess > 0) {
    messages.push(
      excess === 1
        ? `O limite é de ${MAX_PHOTOS} fotos: 1 ficou de fora.`
        : `O limite é de ${MAX_PHOTOS} fotos: ${excess} ficaram de fora.`,
    );
  }
  if (failures > 0) {
    messages.push(
      failures === 1
        ? "1 arquivo não pôde ser aberto."
        : `${failures} arquivos não puderam ser abertos.`,
    );
  }
  if (heicFailures > 0) {
    messages.push(
      heicFailures === 1
        ? "1 foto está em HEIC, que este navegador não abre. Envie em JPG ou use o Safari."
        : `${heicFailures} fotos estão em HEIC, que este navegador não abre. Envie em JPG ou use o Safari.`,
    );
  }
  return messages.join(" ") || null;
};

export const useImportacaoDeFotos = () => {
  const [progress, setProgress] = useState<ImportProgress | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const importId = useRef(0);

  const cancelImport = () => {
    importId.current += 1;
    setProgress(null);
    useRetrospectivaStore.getState().finishProcessing("importacao");
  };

  useEffect(
    () => () => {
      importId.current += 1;
    },
    [],
  );

  const importPhotos = async (files: File[]) => {
    const { photos, addPhoto, startProcessing, finishProcessing } =
      useRetrospectivaStore.getState();
    if (!startProcessing("importacao")) return;

    const { setNotice } = useLacunaStore.getState();
    const accepted = files.slice(0, MAX_PHOTOS - photos.length);
    const currentImport = ++importId.current;
    const isCurrent = () => currentImport === importId.current;
    let failures = 0;
    let heicFailures = 0;

    setNotice(null);
    try {
      for (const [index, file] of accepted.entries()) {
        setProgress({ current: index + 1, total: accepted.length });
        const position = useRetrospectivaStore.getState().photos.length;
        const maxSize =
          position < FULL_SIZE_PHOTOS ? PHOTO_SIZE : REDUCED_PHOTO_SIZE;

        try {
          const source = await createPhotoSource(file, maxSize);
          if (!isCurrent()) {
            releaseCanvas(source);
            return;
          }
          addPhoto({
            name: file.name,
            source,
            color: extractMainColor(source) ?? theme.colors.ink,
          });
        } catch {
          if (!isCurrent()) return;
          if (isHeic(file)) heicFailures += 1;
          else failures += 1;
        }
      }
      setNotice(
        getMessage(files.length - accepted.length, failures, heicFailures),
      );
    } finally {
      if (isCurrent()) {
        setProgress(null);
        finishProcessing("importacao");
      }
    }
  };

  const handleFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const files = [...(event.target.files ?? [])];
    event.target.value = "";
    if (files.length > 0) void importPhotos(files);
  };

  return {
    progress,
    inputRef,
    openFilePicker: () => inputRef.current?.click(),
    handleFiles,
    cancelImport,
  };
};
