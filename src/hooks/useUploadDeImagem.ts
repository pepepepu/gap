import { useRef, type ChangeEvent } from "react";
import { useLacunaStore } from "../store/useLacunaStore";
import { createExportImage, loadImage } from "../utils/imagem";

export const useUploadDeImagem = () => {
  const previewImage = useLacunaStore((state) => state.previewImage);
  const imageName = useLacunaStore((state) => state.imageName);
  const setImage = useLacunaStore((state) => state.setImage);
  const setNotice = useLacunaStore((state) => state.setNotice);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastUploadId = useRef(0);

  const replaceImage = (
    preview: string | null,
    exportImage: string | null,
    name: string | null,
  ) => {
    const previous = useLacunaStore.getState().previewImage;
    setImage(preview, exportImage, name);
    if (previous) URL.revokeObjectURL(previous);
  };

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
      if (!isCurrent()) {
        URL.revokeObjectURL(url);
        return;
      }
      replaceImage(url, createExportImage(image), file.name);
    } catch {
      URL.revokeObjectURL(url);
      if (isCurrent()) {
        setNotice(
          "Não foi possível abrir esta imagem. Tente um arquivo JPG, PNG ou WebP.",
        );
      }
    }
  };

  const handleRemoveImage = () => {
    lastUploadId.current += 1;
    replaceImage(null, null, null);
  };

  return {
    previewImage,
    imageName,
    fileInputRef,
    openFilePicker,
    handleImageUpload,
    handleRemoveImage,
  };
};
