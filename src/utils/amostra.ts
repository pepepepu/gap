import { getSampleTimes } from "../render/retrospectiva/amostragem";
import { copyVideoFrame, openPlayer, seekVideo } from "./clipe";
import { releaseCanvas } from "./imagem";

export const createVideoSample = async (
  file: Blob,
  maxSize: number,
  signal: AbortSignal,
) => {
  const { player, duration } = await openPlayer(file, signal);
  const frames: HTMLCanvasElement[] = [];
  const { videoWidth, videoHeight } = player.video;
  const ratio =
    Math.max(videoWidth, videoHeight) / Math.min(videoWidth, videoHeight);
  const size = Math.round(maxSize * Math.min(1, Math.sqrt((ratio * 9) / 16)));

  try {
    for (const time of getSampleTimes(duration)) {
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
  } finally {
    player.dispose();
  }
};
