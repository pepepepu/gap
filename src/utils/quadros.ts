import { FRAME_RATE } from "./codificacao";
import { seekVideo, type ClipPlayer } from "./clipe";
import { releaseCanvas } from "./imagem";
import { readVideoTrack, type MovieTrack } from "./leituraDeMp4";

export interface FrameFeed {
  canvas: HTMLCanvasElement;
  read: (time: number) => Promise<number>;
  dispose: () => void;
}

export interface PaintArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type FramePainter = (
  context: CanvasRenderingContext2D,
  area: PaintArea,
) => void;

export interface FrameReader {
  times: number[];
  read: (time: number) => Promise<number>;
  paint: FramePainter;
  dispose: () => void;
}

const MAX_FRAME_SIZE = 1920;
const TIME_MARGIN = 0.001;
const DEFAULT_INTERVAL = 1 / 60;
const RATE_TOLERANCE = 0.02;
const MAX_READY_FRAMES = 3;
const MAX_DECODE_QUEUE = 4;
const READ_WINDOW = 4 * 1024 * 1024;
const MAX_FRAME_DELAY = 0.12;
const STALL_LIMIT = 6000;
const CHECK_SIZE = 24;
const MAX_CHECK_DIFFERENCE = 6;

const getFrameTimes = ({ samples }: MovieTrack) =>
  samples.map(({ time }) => time).sort((a, b) => a - b);

const createSampleReader = (file: Blob) => {
  let start = 0;
  let bytes = new Uint8Array(0);
  return async (offset: number, size: number) => {
    if (offset < start || offset + size > start + bytes.length) {
      const end = offset + Math.max(size, READ_WINDOW);
      bytes = new Uint8Array(await file.slice(offset, end).arrayBuffer());
      start = offset;
    }
    return bytes.subarray(offset - start, offset - start + size);
  };
};

const createDecodedReader = async (
  track: MovieTrack,
  file: Blob,
  video: HTMLVideoElement,
  startTime: number,
  signal: AbortSignal,
): Promise<FrameReader> => {
  const { samples, rotation, codec, description } = track;
  const config: VideoDecoderConfig = {
    codec,
    description,
    codedWidth: track.width,
    codedHeight: track.height,
  };
  const { supported } = await VideoDecoder.isConfigSupported(config);
  if (!supported) throw new Error("Codec sem decodificador direto");

  const readSample = createSampleReader(file);
  const ready: VideoFrame[] = [];
  let current: VideoFrame | null = null;
  let failure: unknown = null;
  let isFlushed = false;
  let isDisposed = false;
  let wake: (() => void) | null = null;
  const notify = () => {
    wake?.();
    wake = null;
  };
  const decoder = new VideoDecoder({
    output: (frame) => {
      if (isDisposed) frame.close();
      else ready.push(frame);
      notify();
    },
    error: (error) => {
      failure = error;
      notify();
    },
  });
  decoder.configure(config);

  let position = 0;
  samples.forEach(({ isKey, time }, index) => {
    if (isKey && time <= startTime + TIME_MARGIN) position = index;
  });

  const waitForOutput = () =>
    new Promise<void>((resolve, reject) => {
      const limit = window.setTimeout(() => {
        wake = null;
        reject(new Error("O decodificador parou"));
      }, STALL_LIMIT);
      const poll = window.setTimeout(notify, 8);
      wake = () => {
        window.clearTimeout(limit);
        window.clearTimeout(poll);
        resolve();
      };
    });

  let lastProgress = performance.now();
  const fill = async () => {
    while (
      position < samples.length &&
      ready.length < MAX_READY_FRAMES &&
      decoder.decodeQueueSize < MAX_DECODE_QUEUE
    ) {
      const { offset, size, time, isKey } = samples[position];
      position += 1;
      const data = await readSample(offset, size);
      signal.throwIfAborted();
      decoder.decode(
        new EncodedVideoChunk({
          type: isKey ? "key" : "delta",
          timestamp: Math.round(time * 1e6),
          data,
        }),
      );
    }
    if (position >= samples.length && !isFlushed) {
      isFlushed = true;
      decoder.flush().then(notify, (error: unknown) => {
        failure ??= error;
        notify();
      });
    }
  };

  let isDrained = false;
  const lastTime = Math.max(...samples.map(({ time }) => time));
  const reader: FrameReader = {
    times: getFrameTimes(track),
    read: async (time) => {
      const target = (time + TIME_MARGIN) * 1e6;
      lastProgress = performance.now();
      while (true) {
        signal.throwIfAborted();
        if (failure) throw failure;
        while (ready.length > 0 && ready[0].timestamp <= target) {
          current?.close();
          current = ready.shift() ?? null;
          lastProgress = performance.now();
        }
        isDrained =
          isFlushed &&
          current !== null &&
          current.timestamp >= Math.round(lastTime * 1e6);
        if (current && (ready.length > 0 || isDrained)) {
          return current.timestamp / 1e6;
        }
        if (!current && ready.length > 0) {
          current = ready.shift() ?? null;
          return time;
        }
        if (performance.now() - lastProgress > STALL_LIMIT) {
          throw new Error("O decodificador parou");
        }
        await fill();
        if (ready.length === 0) await waitForOutput();
      }
    },
    paint: (context, { x, y, width, height }) => {
      if (!current) return;
      const isSideways = rotation === 90 || rotation === 270;
      const drawWidth = isSideways ? height : width;
      const drawHeight = isSideways ? width : height;
      context.save();
      context.translate(x + width / 2, y + height / 2);
      context.rotate((rotation * Math.PI) / 180);
      context.drawImage(
        current,
        -drawWidth / 2,
        -drawHeight / 2,
        drawWidth,
        drawHeight,
      );
      context.restore();
    },
    dispose: () => {
      isDisposed = true;
      notify();
      ready.splice(0).forEach((frame) => frame.close());
      current?.close();
      current = null;
      if (decoder.state !== "closed") decoder.close();
    },
  };

  try {
    await seekVideo(video, startTime + TIME_MARGIN, signal);
    await reader.read(startTime);
    if (!looksLikeVideo(reader, video)) {
      throw new Error("Leitura direta diferente do vídeo");
    }
    return reader;
  } catch (error) {
    reader.dispose();
    throw error;
  }
};

const readThumbnail = (paint: FramePainter) => {
  const canvas = document.createElement("canvas");
  canvas.width = CHECK_SIZE;
  canvas.height = CHECK_SIZE;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  paint(context, { x: 0, y: 0, width: CHECK_SIZE, height: CHECK_SIZE });
  const { data } = context.getImageData(0, 0, CHECK_SIZE, CHECK_SIZE);
  releaseCanvas(canvas);
  return data;
};

const looksLikeVideo = (reader: FrameReader, video: HTMLVideoElement) => {
  const decoded = readThumbnail(reader.paint);
  const shown = readThumbnail(createVideoPainter(video));
  if (!decoded || !shown) return false;
  let difference = 0;
  for (let index = 0; index < shown.length; index += 1) {
    difference += Math.abs(decoded[index] - shown[index]);
  }
  return difference / (CHECK_SIZE ** 2 * 3) <= MAX_CHECK_DIFFERENCE;
};

export const createVideoPainter =
  (video: HTMLVideoElement): FramePainter =>
  (context, { x, y, width, height }) =>
    context.drawImage(video, x, y, width, height);

const createSoughtReader = (
  video: HTMLVideoElement,
  times: number[],
  signal: AbortSignal,
): FrameReader => ({
  times,
  read: async (time) => {
    const end = Math.max(0, video.duration - TIME_MARGIN);
    const target = Math.min(end, time + TIME_MARGIN);
    const shownTime = await seekVideo(video, target, signal);
    const isKnown =
      shownTime !== null &&
      shownTime <= target &&
      target - shownTime < MAX_FRAME_DELAY;
    return isKnown ? shownTime : time;
  },
  paint: createVideoPainter(video),
  dispose: () => video.pause(),
});

const getMeanInterval = (times: number[]) =>
  times.length > 1
    ? (times[times.length - 1] - times[0]) / (times.length - 1)
    : DEFAULT_INTERVAL;

export const createFrameClock = (
  startTime: number,
  firstFrameTime: number,
  times: number[],
) => {
  const isNear =
    firstFrameTime <= startTime && startTime - firstFrameTime < MAX_FRAME_DELAY;
  const origin = isNear ? firstFrameTime : startTime;
  const interval = getMeanInterval(times);
  const middle = Math.min(interval, 1 / FRAME_RATE) / 2;
  const first = times.findIndex(
    (time) => Math.abs(time - firstFrameTime) < TIME_MARGIN,
  );
  const stride = Math.round(1 / (interval * FRAME_RATE));
  const isLocked =
    first >= 0 &&
    stride > 0 &&
    Math.abs(interval * stride * FRAME_RATE - 1) < RATE_TOLERANCE;

  return (time: number) => {
    const elapsed = time - startTime;
    const expected = origin + elapsed;
    const frame = Math.round(elapsed * FRAME_RATE);
    const locked = isLocked ? times[first + frame * stride] : undefined;
    return locked !== undefined && Math.abs(locked - expected) < 1 / FRAME_RATE
      ? locked
      : expected + middle;
  };
};

export const createFrameReader = async (
  { video, file }: Pick<ClipPlayer, "video" | "file">,
  startTime: number,
  signal: AbortSignal,
): Promise<FrameReader> => {
  const track = await readVideoTrack(file).catch(() => null);
  signal.throwIfAborted();
  const times = track ? getFrameTimes(track) : [];
  let isDirect = track !== null && typeof VideoDecoder === "function";
  let reader = createSoughtReader(video, times, signal);
  if (track && isDirect) {
    try {
      reader = await createDecodedReader(track, file, video, startTime, signal);
    } catch {
      signal.throwIfAborted();
      isDirect = false;
    }
  }

  return {
    times,
    read: async (time) => {
      try {
        return await reader.read(time);
      } catch (error) {
        signal.throwIfAborted();
        if (!isDirect) throw error;
        isDirect = false;
        reader.dispose();
        reader = createSoughtReader(video, times, signal);
        return reader.read(time);
      }
    },
    paint: (context, area) => reader.paint(context, area),
    dispose: () => reader.dispose(),
  };
};

export const createFrameFeed = async (
  player: ClipPlayer,
  startTime: number,
  signal: AbortSignal,
): Promise<FrameFeed> => {
  const { videoWidth, videoHeight } = player.video;
  const scale = Math.min(1, MAX_FRAME_SIZE / Math.max(videoWidth, videoHeight));
  const canvas = document.createElement("canvas");
  const width = Math.round(videoWidth * scale);
  const height = Math.round(videoHeight * scale);
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("Canvas indisponível");
  context.imageSmoothingQuality = "high";
  if (player.isMirrored) context.setTransform(-1, 0, 0, 1, width, 0);

  const reader = await createFrameReader(player, startTime, signal);
  let shownTime = Number.NaN;
  let getSourceTime: ((time: number) => number) | null = null;
  return {
    canvas,
    read: async (time) => {
      getSourceTime ??= createFrameClock(
        startTime,
        await reader.read(startTime),
        reader.times,
      );
      const pictureTime = await reader.read(getSourceTime(time));
      if (pictureTime !== shownTime) {
        shownTime = pictureTime;
        reader.paint(context, { x: 0, y: 0, width, height });
      }
      return pictureTime;
    },
    dispose: () => {
      reader.dispose();
      releaseCanvas(canvas);
    },
  };
};
