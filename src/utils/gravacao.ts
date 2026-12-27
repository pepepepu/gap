const FRAME_RATE = 30;
const BIT_RATE = 12000000;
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

interface RecordingOptions {
  canvas: HTMLCanvasElement;
  duration: number;
  signal: AbortSignal;
  drawFrame: (timeMs: number) => void;
  onProgress: (timeMs: number) => void;
}

export const canRecordCanvas = () =>
  typeof MediaRecorder !== "undefined" &&
  typeof HTMLCanvasElement.prototype.captureStream === "function";

const findSupportedType = (types: string[]) =>
  types.find((type) => MediaRecorder.isTypeSupported(type));

const getVideoTypes = () => {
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
  { canvas, duration, signal, drawFrame, onProgress }: RecordingOptions,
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
      let lastFrame = 0;
      const tick = () => {
        const elapsed = performance.now() - startTime;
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
    };

    signal.addEventListener("abort", handleAbort);
    try {
      recorder.start();
    } catch (error) {
      settle(() => reject(error));
    }
  });

export const recordCanvas = async (
  options: RecordingOptions,
): Promise<Blob> => {
  let failure: unknown;
  for (const type of getVideoTypes()) {
    try {
      return await recordWithType(options, type);
    } catch (error) {
      options.signal.throwIfAborted();
      failure = error;
    }
  }
  throw failure;
};
