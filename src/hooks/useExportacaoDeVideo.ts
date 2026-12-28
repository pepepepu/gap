import { useEffect, useRef, useState } from "react";
import { useLacunaStore } from "../store/useLacunaStore";
import { downloadFile } from "../utils/exportacao";
import { recordCanvas, type VideoRecipe } from "../utils/gravacao";
import { releaseCanvas } from "../utils/imagem";
import { useTelaAcesa } from "./useTelaAcesa";

const PROGRESS_INTERVAL = 100;

interface RecordedVideo {
  file: File;
  url: string;
}

const createFile = (video: Blob, name: string) =>
  new File([video], `${name}.${video.type === "video/mp4" ? "mp4" : "webm"}`, {
    type: video.type,
  });

const canShareFile = (file: File) =>
  window.matchMedia("(pointer: coarse)").matches &&
  typeof navigator.share === "function" &&
  Boolean(navigator.canShare?.({ files: [file] }));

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
      canvas.width = recipe.width;
      canvas.height = recipe.height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas indisponível");

      const { dispose: release, ...source } = await recipe.open(
        context,
        signal,
      );
      dispose = release;
      signal.throwIfAborted();

      const recording = await recordCanvas({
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
    if (!video) return;
    try {
      await navigator.share({ files: [video.file] });
    } catch (error) {
      const isCancelled =
        error instanceof DOMException && error.name === "AbortError";
      if (!isCancelled) download();
    }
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
