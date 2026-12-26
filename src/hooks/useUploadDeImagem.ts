import { useRef, type ChangeEvent } from "react";
import { useLacunaStore } from "../store/useLacunaStore";
import { copyFile, createPreviewSource } from "../utils/imagem";
import { extractColors } from "../utils/paleta";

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
    input.value = "";
    setNotice(null);

    try {
      const imageFile = await copyFile(file);
      const previewSource = await createPreviewSource(imageFile);
      if (!isCurrent()) return;

      setImage({
        previewSource,
        imageFile,
        imageName: file.name,
        photoColors: extractColors(previewSource),
      });
    } catch {
      if (isCurrent() && useLacunaStore.getState().screen === "galeria") {
        setNotice(
          "Não foi possível abrir esta imagem. Tente um arquivo JPG, PNG ou WebP.",
        );
      }
    }
  };

  const handleRemoveImage = () => {
    lastUploadId.current += 1;
    setImage(null);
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
