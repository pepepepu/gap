import { MAX_CLIP_LENGTH, MIN_CLIP_LENGTH } from "../constants/clipe";
import { getVideoTypes } from "./gravacao";

export const MAX_RECORDING = MAX_CLIP_LENGTH * 1000;
const MIN_RECORDING = MIN_CLIP_LENGTH * 1000;
const TICK_INTERVAL = 100;
const BIT_RATE = 10000000;
const KEY_FRAME_INTERVAL = 1000;

export interface StreamRecording {
  result: Promise<Blob>;
  stop: (isImmediate?: boolean) => void;
  cancel: () => void;
}

export const canRecordStream = () => typeof MediaRecorder !== "undefined";

export const recordStream = (
  stream: MediaStream,
  onProgress: (elapsed: number) => void,
): StreamRecording => {
  const types = getVideoTypes();
  let recorder: MediaRecorder | null = null;
  let chunks: Blob[] = [];
  let startTime: number | null = null;
  let stopTime = MAX_RECORDING;
  let timer: ReturnType<typeof setInterval> | undefined;
  let resolveResult: (video: Blob) => void;
  let rejectResult: (error: Error) => void;
  const result = new Promise<Blob>((resolve, reject) => {
    resolveResult = resolve;
    rejectResult = reject;
  });

  const getElapsed = () =>
    startTime === null ? 0 : performance.now() - startTime;

  const release = () => {
    clearInterval(timer);
    if (!recorder) return;
    recorder.onstart = null;
    recorder.ondataavailable = null;
    recorder.onerror = null;
    recorder.onstop = null;
    if (recorder.state !== "inactive") recorder.stop();
    recorder = null;
  };

  const finish = () => {
    const type = (recorder?.mimeType || chunks[0]?.type || "").split(";")[0];
    const video = new Blob(chunks, { type });
    release();
    if (video.size > 0) resolveResult(video);
    else rejectResult(new Error("Gravação vazia"));
  };

  const stopRecorder = () => {
    clearInterval(timer);
    if (recorder?.state === "recording") recorder.stop();
  };

  const tick = () => {
    const elapsed = getElapsed();
    onProgress(Math.min(elapsed, MAX_RECORDING));
    if (elapsed >= stopTime) stopRecorder();
  };

  const begin = () => {
    release();
    if (types.length === 0) {
      rejectResult(new Error("Falha ao gravar a câmera"));
      return;
    }

    const mimeType = types.shift();
    chunks = [];
    startTime = null;
    try {
      recorder = new MediaRecorder(stream, {
        ...(mimeType && { mimeType }),
        videoBitsPerSecond: BIT_RATE,
        videoKeyFrameIntervalDuration: KEY_FRAME_INTERVAL,
      } as MediaRecorderOptions);
      recorder.onstart = () => {
        startTime = performance.now();
        timer = setInterval(tick, TICK_INTERVAL);
      };
      recorder.ondataavailable = ({ data }) => {
        if (data.size > 0) chunks.push(data);
      };
      recorder.onerror = begin;
      recorder.onstop = finish;
      recorder.start();
    } catch {
      begin();
    }
  };

  begin();

  return {
    result,
    stop: (isImmediate = false) => {
      stopTime = Math.min(stopTime, isImmediate ? 0 : MIN_RECORDING);
      if (isImmediate || getElapsed() >= stopTime) stopRecorder();
    },
    cancel: () => {
      release();
      rejectResult(new Error("Gravação cancelada"));
    },
  };
};
