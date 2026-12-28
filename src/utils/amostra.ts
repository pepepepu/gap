import { clampTrim, type Trim } from "../constants/clipe";
import { FIRST_SAMPLE, SAMPLE_LIMITS } from "../constants/retrospectiva";
import { getSampleTimes } from "../render/retrospectiva/amostragem";
import {
  copyVideoFrame,
  openPlayer,
  seekVideo,
  type ClipPlayer,
} from "./clipe";
import { releaseCanvas } from "./imagem";

const getFrameSize = ({ videoWidth, videoHeight }: HTMLVideoElement) => {
  const ratio =
    Math.max(videoWidth, videoHeight) / Math.min(videoWidth, videoHeight);
  return Math.min(1, Math.sqrt((ratio * 9) / 16));
};

export const sampleFrames = async (
  player: ClipPlayer,
  trim: Trim,
  size: number,
  signal: AbortSignal,
) => {
  const frames: HTMLCanvasElement[] = [];
  try {
    for (const time of getSampleTimes(trim)) {
      await seekVideo(player.video, time, signal);
      const frame = document.createElement("canvas");
      frames.push(frame);
      copyVideoFrame(player, frame, size);
      if (!frame.width) throw new Error("Falha ao copiar o quadro");
    }
    return { frames, source: frames[Math.floor(frames.length / 2)] };
  } catch (error) {
    frames.forEach(releaseCanvas);
    throw error;
  }
};

export const createVideoSample = async (
  file: Blob,
  maxSize: number,
  signal: AbortSignal,
) => {
  const { player, duration } = await openPlayer(file, signal);
  try {
    const trim = clampTrim(duration, FIRST_SAMPLE, SAMPLE_LIMITS);
    const size = Math.round(maxSize * getFrameSize(player.video));
    const sample = await sampleFrames(player, trim, size, signal);
    return { ...sample, clip: { file, duration, ...trim } };
  } finally {
    player.dispose();
  }
};
