import { clampTrim, FULL_TRIM, type Trim } from "../constants/clipe";
import type { LoadedMedia } from "../store/useLacunaStore";
import { copyVideoFrame, openPlayer, seekVideo } from "./clipe";
import { createPreviewSource } from "./imagem";
import { extractColors } from "./paleta";

export const loadPhoto = async (
  mediaFile: Blob,
  mediaName: string,
): Promise<LoadedMedia> => {
  const previewSource = await createPreviewSource(mediaFile);
  return {
    previewSource,
    mediaFile,
    mediaName,
    photoColors: extractColors(previewSource),
    clip: null,
  };
};

export const loadVideo = async (
  mediaFile: Blob,
  mediaName: string,
  signal: AbortSignal,
  trim: Trim = FULL_TRIM,
): Promise<LoadedMedia> => {
  const { player, duration } = await openPlayer(mediaFile, signal);
  try {
    const { start, length } = clampTrim(duration, trim);
    await seekVideo(player.video, start, signal);
    copyVideoFrame(player.video, player.frame);
    return {
      previewSource: player.frame,
      mediaFile,
      mediaName,
      photoColors: extractColors(player.frame),
      clip: { player, duration, start, length },
    };
  } catch (error) {
    player.dispose();
    throw error;
  }
};
