import { useRef, type ChangeEvent } from "react";
import { selectIsBusy, useLacunaStore } from "../store/useLacunaStore";
import { isVideoFile } from "../utils/clipe";
import { copyFile } from "../utils/imagem";
import { loadPhoto, loadVideo } from "../utils/midia";
import { deleteDraft } from "../utils/rascunho";
import { runMediaLoad } from "./carregamentoDeMidia";

export const useUploadDeImagem = () => {
  const hasMedia = useLacunaStore((state) => state.mediaFile !== null);
  const isVideo = useLacunaStore((state) => state.clip !== null);
  const isBusy = useLacunaStore(selectIsBusy);
  const mediaName = useLacunaStore((state) => state.mediaName);
  const setMedia = useLacunaStore((state) => state.setMedia);
  const discardGallery = useLacunaStore((state) => state.discardGallery);
  const setNotice = useLacunaStore((state) => state.setNotice);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastUploadId = useRef(0);

  const openFilePicker = () => fileInputRef.current?.click();

  const uploadVideo = (file: File, isCurrent: () => boolean) =>
    runMediaLoad(async (signal) => {
      try {
        const media = await loadVideo(file, file.name, signal);
        if (signal.aborted || !isCurrent()) {
          media.clip?.player?.dispose();
          return;
        }
        setMedia(media);
      } catch {
        if (signal.aborted) return;
        setNotice(
          "Este navegador não conseguiu abrir o vídeo. Tente um arquivo MP4 (H.264).",
        );
      }
    });

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file || selectIsBusy(useLacunaStore.getState())) return;

    const uploadId = ++lastUploadId.current;
    const isCurrent = () => uploadId === lastUploadId.current;
    input.value = "";
    setNotice(null);
    if (isVideoFile(file)) {
      await uploadVideo(file, isCurrent);
      return;
    }

    try {
      const photo = await loadPhoto(await copyFile(file), file.name);
      if (isCurrent()) setMedia(photo);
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
    hasMedia,
    isVideo,
    isBusy,
    mediaName,
    fileInputRef,
    openFilePicker,
    handleUpload,
    handleDiscard,
  };
};
