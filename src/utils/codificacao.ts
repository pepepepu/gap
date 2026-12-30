import { createMp4, type EncodedSample, type VideoTrack } from "./mp4";

export const FRAME_RATE = 30;
export const BIT_RATE = 12000000;

const MAX_ENCODE_QUEUE = 3;
const KEY_INTERVAL = 30;
const POLL_DELAY = 4;
const STALL_LIMIT = 20000;
const WORK_BUDGET = 32;
const PROFILES = ["4D00", "42E0", "6400"];
const LEVELS = [
  { maxBlocks: 8192, code: "28" },
  { maxBlocks: 8704, code: "2A" },
  { maxBlocks: 22080, code: "32" },
];
const COLOR_CODES: Record<string, number> = {
  bt709: 1,
  bt470bg: 5,
  smpte170m: 6,
  "iec61966-2-1": 13,
};

interface EncodingOptions {
  canvas: HTMLCanvasElement;
  duration: number;
  signal: AbortSignal;
  renderFrame: (timeMs: number) => Promise<void> | void;
  onProgress: (timeMs: number) => void;
}

const wait = (delay: number) =>
  new Promise((resolve) => setTimeout(resolve, delay));

export const canEncodeVideo = () =>
  typeof VideoEncoder === "function" && typeof VideoFrame === "function";

export const getFrameCount = (durationMs: number) =>
  Math.max(1, Math.round((durationMs * FRAME_RATE) / 1000));

export const getFrameTimestamp = (index: number) =>
  Math.round((index * 1e6) / FRAME_RATE);

export const getCodecs = (width: number, height: number) => {
  const blocks = Math.ceil(width / 16) * Math.ceil(height / 16);
  const level =
    LEVELS.find(({ maxBlocks }) => blocks <= maxBlocks) ??
    LEVELS[LEVELS.length - 1];
  return PROFILES.map((profile) => `avc1.${profile}${level.code}`);
};

const findConfig = async (width: number, height: number) => {
  for (const codec of getCodecs(width, height)) {
    const config: VideoEncoderConfig = {
      codec,
      width,
      height,
      bitrate: BIT_RATE,
      framerate: FRAME_RATE,
      latencyMode: "quality",
      avc: { format: "avc" },
    };
    try {
      const { supported } = await VideoEncoder.isConfigSupported(config);
      if (supported) return config;
    } catch {
      continue;
    }
  }
  throw new Error("Sem codificador H.264");
};

const toBytes = (source: AllowSharedBufferSource) =>
  ArrayBuffer.isView(source)
    ? new Uint8Array(
        source.buffer,
        source.byteOffset,
        source.byteLength,
      ).slice()
    : new Uint8Array(source).slice();

const getColor = (
  space: VideoColorSpaceInit | undefined,
): VideoTrack["color"] => {
  const primaries = COLOR_CODES[space?.primaries ?? ""];
  const transfer = COLOR_CODES[space?.transfer ?? ""];
  const matrix = COLOR_CODES[space?.matrix ?? ""];
  if (!primaries || !transfer || !matrix) return undefined;
  return { primaries, transfer, matrix, full: space?.fullRange ?? false };
};

export const encodeCanvas = async ({
  canvas,
  duration,
  signal,
  renderFrame,
  onProgress,
}: EncodingOptions): Promise<Blob> => {
  const { width, height } = canvas;
  const config = await findConfig(width, height);
  signal.throwIfAborted();

  const samples: EncodedSample[] = [];
  let description: Uint8Array | null = null;
  let color: VideoTrack["color"];
  let failure: unknown = null;
  const encoder = new VideoEncoder({
    output: (chunk, metadata) => {
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      samples.push({
        data,
        timestamp: chunk.timestamp,
        isKey: chunk.type === "key",
      });
      const decoderConfig = metadata?.decoderConfig;
      if (decoderConfig?.description) {
        description ??= toBytes(decoderConfig.description);
        color ??= getColor(decoderConfig.colorSpace);
      }
    },
    error: (error) => {
      failure = error;
    },
  });
  const check = () => {
    signal.throwIfAborted();
    if (failure) throw failure;
  };

  try {
    encoder.configure(config);
    const count = getFrameCount(duration);
    let lastPause = performance.now();
    for (let index = 0; index < count; index += 1) {
      await renderFrame((index * 1000) / FRAME_RATE);
      check();
      const timestamp = getFrameTimestamp(index);
      const frame = new VideoFrame(canvas, {
        timestamp,
        duration: getFrameTimestamp(index + 1) - timestamp,
        alpha: "discard",
      });
      try {
        encoder.encode(frame, { keyFrame: index % KEY_INTERVAL === 0 });
      } finally {
        frame.close();
      }

      const queuedAt = performance.now();
      while (encoder.encodeQueueSize > MAX_ENCODE_QUEUE) {
        await wait(POLL_DELAY);
        check();
        if (performance.now() - queuedAt > STALL_LIMIT) {
          throw new Error("O codificador parou");
        }
      }
      if (performance.now() - lastPause > WORK_BUDGET) {
        onProgress(((index + 1) * 1000) / FRAME_RATE);
        await wait(0);
        check();
        lastPause = performance.now();
      }
    }
    await encoder.flush();
    check();
    if (!description || samples.length !== count) {
      throw new Error("Vídeo incompleto");
    }
    onProgress(duration);
    return createMp4({
      width,
      height,
      frameRate: FRAME_RATE,
      description,
      color,
      samples,
    });
  } finally {
    if (encoder.state !== "closed") encoder.close();
    samples.length = 0;
  }
};
