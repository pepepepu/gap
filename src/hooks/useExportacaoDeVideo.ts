import { useEffect, useRef, useState } from "react";
import { getCaption, VIDEO_SIZE } from "../constants/retrospectiva";
import { getSeason } from "../constants/temporada";
import { loadFonts } from "../render/fontes";
import {
  drawRetrospective,
  obterDuracaoCicloMs,
} from "../render/retrospectiva";
import { getStep, getTimeline } from "../render/retrospectiva/tempo";
import { useLacunaStore } from "../store/useLacunaStore";
import {
  selectScene,
  useRetrospectivaStore,
} from "../store/useRetrospectivaStore";
import { downloadFile } from "../utils/exportacao";
import { recordCanvas } from "../utils/gravacao";
import { releaseCanvas } from "../utils/imagem";
import { useTelaAcesa } from "./useTelaAcesa";

const PROGRESS_INTERVAL = 100;
const FAST_CUT_DURATION = 170;

interface RecordedVideo {
  file: File;
  url: string;
}

const createFile = (video: Blob) =>
  new File(
    [video],
    `${getSeason().fileName}.${video.type === "video/mp4" ? "mp4" : "webm"}`,
    { type: video.type },
  );

const canShareFile = (file: File) =>
  window.matchMedia("(pointer: coarse)").matches &&
  typeof navigator.share === "function" &&
  Boolean(navigator.canShare?.({ files: [file] }));

export const useExportacaoDeVideo = (onClose: () => void) => {
  const [scene] = useState(() => selectScene(useRetrospectivaStore.getState()));
  const duration = obterDuracaoCicloMs(scene);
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
    let lastStep = -1;
    let lastProgress = 0;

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
      await loadFonts(
        scene.font,
        `${scene.leftText}${scene.rightText}${getCaption(scene)}`,
      );
      signal.throwIfAborted();

      canvas.width = VIDEO_SIZE.width;
      canvas.height = VIDEO_SIZE.height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas indisponível");

      const recording = await recordCanvas({
        canvas,
        duration,
        signal,
        drawFrame: (time) => {
          const step = getStep(scene, time);
          if (step === lastStep) {
            context.drawImage(canvas, 0, 0, 1, 1, 0, 0, 1, 1);
            return;
          }
          lastStep = step;
          drawRetrospective(context, scene, time);
        },
        onProgress: (time) => {
          const isDone = time >= duration;
          if (!isDone && time - lastProgress < PROGRESS_INTERVAL) return;
          lastProgress = time;
          setElapsed(time);
        },
      });
      document.removeEventListener("visibilitychange", handleVisibility);
      const file = createFile(recording);
      setVideo({ file, url: URL.createObjectURL(file) });
    };

    document.addEventListener("visibilitychange", handleVisibility);
    record()
      .catch(() => fail("Não foi possível gravar o vídeo. Tente novamente."))
      .finally(() => {
        if (!signal.aborted) releaseCanvas(canvas);
      });

    return () => {
      controller.abort();
      document.removeEventListener("visibilitychange", handleVisibility);
      releaseCanvas(canvas);
    };
  }, [scene, duration]);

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
    hasFastCuts: getTimeline(scene).stepDuration < FAST_CUT_DURATION,
    download,
    share,
  };
};
