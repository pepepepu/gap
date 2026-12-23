import { useRef, type ChangeEvent } from "react";
import { useLacunaStore } from "../store/useLacunaStore";
import {
  createExportImage,
  createPreviewSource,
  loadImage,
} from "../utils/imagem";

export const useUploadDeImagem = () => {
  const hasImage = useLacunaStore((state) => state.previewSource !== null);
  const imageName = useLacunaStore((state) => state.imageName);
  const setImage = useLacunaStore((state) => state.setImage);
  const setNotice = useLacunaStore((state) => state.setNotice);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastUploadId = useRef(0);

  const openFilePicker = () => fileInputRef.current?.click();

  const handleImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;

    const uploadId = ++lastUploadId.current;
    const isCurrent = () => uploadId === lastUploadId.current;
    const url = URL.createObjectURL(file);
    input.value = "";
    setNotice(null);

    try {
      const image = await loadImage(url);
      if (!isCurrent()) return;
      setImage(createPreviewSource(image), createExportImage(image), file.name);
    } catch {
      if (isCurrent()) {
        setNotice(
          "Não foi possível abrir esta imagem. Tente um arquivo JPG, PNG ou WebP.",
        );
      }
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  const handleRemoveImage = () => {
    lastUploadId.current += 1;
    setImage(null, null, null);
  };

  return {
    hasImage,
    imageName,
    fileInputRef,
    openFilePicker,
    handleImageUpload,
    handleRemoveImage,
  };
};
