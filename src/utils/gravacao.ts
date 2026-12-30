import {
  BIT_RATE,
  canEncodeVideo,
  encodeCanvas,
  FRAME_RATE,
} from "./codificacao";

const H264_TYPES = [
  "video/mp4;codecs=avc1.640028",
  "video/mp4;codecs=avc1.4D0028",
  "video/mp4;codecs=avc1.42E028",
  "video/mp4;codecs=avc1.42E01E",
  "video/mp4;codecs=avc1",
];
const BASELINE_TYPES = H264_TYPES.slice(2);
const WEBM_TYPES = [
  "video/webm;codecs=vp9",
  "video/webm;codecs=vp8",
  "video/webm",
];

const STALL_LIMIT = 8000;

export const UNSUPPORTED_VIDEO_NOTICE =
  "Este navegador não grava vídeo. Atualize-o ou abra o gap[] no Safari ou no Chrome.";

export interface FrameSource {
  drawFrame: (timeMs: number) => void;
  renderFrame?: (timeMs: number) => Promise<void>;
  prepareAttempt?: () => Promise<void>;
  start?: () => Promise<void>;
  getElapsed?: () => number;
}

export interface VideoRecipe {
  width: number;
  height: number;
  duration: number;
  getFileName: () => string;
  open: (
    context: CanvasRenderingContext2D,
    signal: AbortSignal,
  ) => Promise<FrameSource & { dispose?: () => void }>;
}

interface RecordingOptions extends FrameSource {
  canvas: HTMLCanvasElement;
  duration: number;
  signal: AbortSignal;
  onProgress: (timeMs: number) => void;
}

export const keepCanvasActive = (context: CanvasRenderingContext2D) =>
  context.drawImage(context.canvas, 0, 0, 1, 1, 0, 0, 1, 1);

const canRecordStream = () =>
  typeof MediaRecorder !== "undefined" &&
  typeof HTMLCanvasElement.prototype.captureStream === "function";

export const canExportVideo = () => canEncodeVideo() || canRecordStream();

const findSupportedType = (types: string[]) =>
  types.find((type) => MediaRecorder.isTypeSupported(type));

export const getVideoTypes = () => {
  const types = new Set(
    [H264_TYPES, BASELINE_TYPES, WEBM_TYPES, ["video/mp4"]].map(
      findSupportedType,
    ),
  );
  types.delete(undefined);
  return types.size > 0 ? [...types] : [undefined];
};

const createRecorder = (stream: MediaStream, mimeType?: string) =>
  new MediaRecorder(stream, {
    ...(mimeType && { mimeType }),
    videoBitsPerSecond: BIT_RATE,
  });

const recordWithType = (
  {
    canvas,
    duration,
    signal,
    drawFrame,
    start,
    getElapsed,
    onProgress,
  }: RecordingOptions,
  mimeType?: string,
): Promise<Blob> =>
  new Promise((resolve, reject) => {
    signal.throwIfAborted();
    drawFrame(0);

    const stream = canvas.captureStream(FRAME_RATE);
    let recorder: MediaRecorder;
    try {
      recorder = createRecorder(stream, mimeType);
    } catch (error) {
      stream.getTracks().forEach((track) => track.stop());
      reject(error);
      return;
    }

    const chunks: Blob[] = [];
    let animationId = 0;
    let isSettled = false;

    const settle = (finish: () => void) => {
      if (isSettled) return;
      isSettled = true;
      cancelAnimationFrame(animationId);
      signal.removeEventListener("abort", handleAbort);
      recorder.ondataavailable = null;
      recorder.onerror = null;
      recorder.onstart = null;
      recorder.onstop = null;
      if (recorder.state !== "inactive") recorder.stop();
      stream.getTracks().forEach((track) => track.stop());
      finish();
      chunks.length = 0;
    };
    const handleAbort = () => settle(() => reject(signal.reason));

    recorder.ondataavailable = ({ data }) => {
      if (data.size > 0) chunks.push(data);
    };
    recorder.onerror = () =>
      settle(() => reject(new Error("Falha ao gravar o vídeo")));
    recorder.onstop = () =>
      settle(() => {
        const type = (recorder.mimeType || chunks[0]?.type || "").split(";")[0];
        const video = new Blob(chunks, { type });
        if (video.size > 0 && type) resolve(video);
        else reject(new Error("Vídeo vazio"));
      });
    recorder.onstart = () => {
      const startTime = performance.now();
      const readElapsed = getElapsed ?? (() => performance.now() - startTime);
      let lastFrame = 0;
      let lastElapsed = 0;
      let lastAdvance = startTime;
      const tick = () => {
        const elapsed = readElapsed();
        if (elapsed !== lastElapsed) {
          lastElapsed = elapsed;
          lastAdvance = performance.now();
        } else if (performance.now() - lastAdvance > STALL_LIMIT) {
          settle(() => reject(new Error("O vídeo parou de avançar")));
          return;
        }
        const frame = Math.floor((elapsed * FRAME_RATE) / 1000);
        if (frame !== lastFrame) {
          lastFrame = frame;
          const time = Math.min(duration - 1, (frame * 1000) / FRAME_RATE);
          drawFrame(time);
          onProgress(Math.min(duration, elapsed));
        }
        if (elapsed >= duration) {
          onProgress(duration);
          recorder.stop();
          return;
        }
        animationId = requestAnimationFrame(tick);
      };
      animationId = requestAnimationFrame(tick);
      start?.().catch((error) => settle(() => reject(error)));
    };

    signal.addEventListener("abort", handleAbort);
    try {
      recorder.start();
    } catch (error) {
      settle(() => reject(error));
    }
  });

const recordCanvas = async (options: RecordingOptions): Promise<Blob> => {
  let failure: unknown;
  for (const type of getVideoTypes()) {
    try {
      await options.prepareAttempt?.();
      return await recordWithType(options, type);
    } catch (error) {
      options.signal.throwIfAborted();
      failure = error;
    }
  }
  throw failure;
};

export const createVideo = async (options: RecordingOptions): Promise<Blob> => {
  if (canEncodeVideo()) {
    try {
      return await encodeCanvas({
        ...options,
        renderFrame: options.renderFrame ?? options.drawFrame,
      });
    } catch (error) {
      options.signal.throwIfAborted();
      if (!canRecordStream()) throw error;
    }
  }
  return recordCanvas(options);
};
