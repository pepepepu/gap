import { useEffect, useRef, useState } from "react";
import { isSameTrim, type Trim } from "../constants/clipe";
import type { RetrospectivePhoto } from "../constants/retrospectiva";
import { useLacunaStore } from "../store/useLacunaStore";
import { useRetrospectivaStore } from "../store/useRetrospectivaStore";
import { openPlayer, seekVideo, type ClipPlayer } from "../utils/clipe";
import { releaseCanvas } from "../utils/imagem";
import { createFilmstrip, drawFilmstrip } from "../utils/miniaturas";
import { createScrubber, type Scrubber } from "../utils/varredura";
import { cancelResample, resampleVideo } from "./reamostragem";

const OPEN_ERROR = "Não foi possível abrir o vídeo para mudar o trecho.";

interface TrimSession {
  player: ClipPlayer;
  scrubber: Scrubber;
  filmstrip: HTMLCanvasElement;
}

const showFrame = (frame: HTMLCanvasElement | null) =>
  useRetrospectivaStore.getState().setScrubFrame(frame);

const openSession = async (
  file: Blob,
  time: number,
  signal: AbortSignal,
): Promise<TrimSession> => {
  const { player } = await openPlayer(file, signal);
  try {
    await seekVideo(player.video, time, signal);
    signal.throwIfAborted();
    return {
      player,
      scrubber: createScrubber(player, showFrame),
      filmstrip: createFilmstrip(),
    };
  } catch (error) {
    player.dispose();
    throw error;
  }
};

const closeSession = ({ player, scrubber, filmstrip }: TrimSession) => {
  showFrame(null);
  scrubber.dispose();
  player.dispose();
  releaseCanvas(filmstrip);
};

export const useTrechoDoVideo = (photo: RetrospectivePhoto) => {
  const { clip } = photo;
  const file = clip?.file ?? null;
  const [session, setSession] = useState<TrimSession | null>(null);
  const [draft, setDraft] = useState<Trim | null>(null);
  const draftRef = useRef<Trim | null>(null);
  const startRef = useRef(clip?.start ?? 0);

  useEffect(() => {
    if (!file) return;
    const controller = new AbortController();
    const { signal } = controller;
    let opened: TrimSession | null = null;

    openSession(file, startRef.current, signal)
      .then((current) => {
        if (signal.aborted) {
          closeSession(current);
          return;
        }
        opened = current;
        setSession(current);
        return drawFilmstrip(current.filmstrip, current.player, signal);
      })
      .catch(() => {
        if (!signal.aborted && !opened) {
          useLacunaStore.getState().setNotice(OPEN_ERROR);
        }
      });

    return () => {
      cancelResample();
      controller.abort();
      if (opened) closeSession(opened);
    };
  }, [file]);

  const updateDraft = (trim: Trim | null) => {
    draftRef.current = trim;
    setDraft(trim);
  };

  return {
    isReady: session !== null,
    filmstrip: session?.filmstrip ?? null,
    trim: draft ?? clip,
    preview: (trim: Trim, time: number) => {
      updateDraft(trim);
      session?.scrubber.seek(time);
    },
    apply: async () => {
      const trim = draftRef.current;
      session?.scrubber.stop();
      if (session && trim && !isSameTrim(trim, clip)) {
        await resampleVideo(photo, session.player, trim);
      }
      updateDraft(null);
      showFrame(null);
    },
  };
};
