import { useEffect, useRef, useState } from "react";
import { useLacunaStore } from "../store/useLacunaStore";
import { canShareFile, downloadFile, shareFile } from "../utils/exportacao";
import { createVideo, type VideoRecipe } from "../utils/gravacao";
import { releaseCanvas } from "../utils/imagem";
import { useTelaAcesa } from "./useTelaAcesa";

const PROGRESS_INTERVAL = 100;

interface RecordedVideo {
  file: File;
  url: string;
}

const toEven = (value: number) => Math.floor(value / 2) * 2;

const createFile = (video: Blob, name: string) =>
  new File([video], `${name}.${video.type === "video/mp4" ? "mp4" : "webm"}`, {
    type: video.type,
  });

export const useExportacaoDeVideo = (
  recipe: VideoRecipe,
  onClose: () => void,
) => {
  const { duration } = recipe;
  const [elapsed, setElapsed] = useState(0);
  const [video, setVideo] = useState<RecordedVideo | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const closeRef = useRef(onClose);
  useTelaAcesa(video === null);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const controller = new AbortController();
    const { signal } = controller;
    let lastProgress = 0;
    let dispose: (() => void) | undefined;
    const releaseSource = () => {
      dispose?.();
      dispose = undefined;
    };

    const fail = (message: string) => {
      if (signal.aborted) return;
      controller.abort();
      useLacunaStore.getState().setNotice(message);
      closeRef.current();
    };

    const handleVisibility = () => {
      if (document.hidden) {
        fail("A gravação parou porque o app saiu da tela. Tente de novo.");
      }
    };

    const record = async () => {
      canvas.width = toEven(recipe.width);
      canvas.height = toEven(recipe.height);
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas indisponível");

      const { dispose: release, ...source } = await recipe.open(
        context,
        signal,
      );
      dispose = release;
      signal.throwIfAborted();

      const recording = await createVideo({
        ...source,
        canvas,
        duration,
        signal,
        onProgress: (time) => {
          const isDone = time >= duration;
          if (!isDone && time - lastProgress < PROGRESS_INTERVAL) return;
          lastProgress = time;
          setElapsed(time);
        },
      });
      document.removeEventListener("visibilitychange", handleVisibility);
      const file = createFile(recording, recipe.getFileName());
      setVideo({ file, url: URL.createObjectURL(file) });
    };

    document.addEventListener("visibilitychange", handleVisibility);
    record()
      .catch(() => fail("Não foi possível gravar o vídeo. Tente novamente."))
      .finally(() => {
        releaseSource();
        if (!signal.aborted) releaseCanvas(canvas);
      });

    return () => {
      controller.abort();
      releaseSource();
      document.removeEventListener("visibilitychange", handleVisibility);
      releaseCanvas(canvas);
    };
  }, [recipe, duration]);

  useEffect(
    () => () => {
      if (video) URL.revokeObjectURL(video.url);
    },
    [video],
  );

  const download = () => {
    if (video) downloadFile(video.file, video.file.name);
  };

  const share = async () => {
    if (video) await shareFile(video.file, download);
  };

  return {
    canvasRef,
    duration,
    elapsed,
    video,
    canShare: video !== null && canShareFile(video.file),
    download,
    share,
  };
};
