import { useRef, type ChangeEvent } from "react";
import { useLacunaStore } from "../store/useLacunaStore";
import { copyFile, createPreviewSource } from "../utils/imagem";
import { extractColors } from "../utils/paleta";
import { deleteDraft } from "../utils/rascunho";

export const useUploadDeImagem = () => {
  const hasImage = useLacunaStore((state) => state.previewSource !== null);
  const imageName = useLacunaStore((state) => state.imageName);
  const setImage = useLacunaStore((state) => state.setImage);
  const discardGallery = useLacunaStore((state) => state.discardGallery);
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

  const handleDiscard = async () => {
    lastUploadId.current += 1;
    discardGallery();
    try {
      await deleteDraft();
    } catch {
      setNotice("Não foi possível apagar o rascunho deste aparelho.");
    }
  };

  return {
    hasImage,
    imageName,
    fileInputRef,
    openFilePicker,
    handleImageUpload,
    handleDiscard,
  };
};
