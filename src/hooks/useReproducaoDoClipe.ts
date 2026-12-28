import { useEffect, useRef, useState } from "react";
import { publishFrame } from "../render/quadro";
import {
  selectClip,
  selectIsBusy,
  useLacunaStore,
} from "../store/useLacunaStore";
import { copyVideoFrame, moveVideo, type ClipPlayer } from "../utils/clipe";
import { extractColors } from "../utils/paleta";

const FRAME_INTERVAL = 1000 / 30 - 4;
const START_TOLERANCE = 0.05;

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const showFrame = ({ video, frame }: ClipPlayer) => {
  copyVideoFrame(video, frame);
  publishFrame(frame);
};

export const useReproducaoDoClipe = () => {
  const clip = useLacunaStore(selectClip);
  const isBusy = useLacunaStore(selectIsBusy);
  const player = clip?.player ?? null;
  const start = clip?.start ?? 0;
  const end = start + (clip?.length ?? 0);
  const [choice, setChoice] = useState<{
    player: ClipPlayer;
    isPlaying: boolean;
  } | null>(null);
  const isPlaying =
    player !== null &&
    (choice?.player === player ? choice.isPlaying : !prefersReducedMotion());

  const rangeRef = useRef({ start, end });
  const colorsRef = useRef<{ player: ClipPlayer; start: number } | null>(null);

  useEffect(() => {
    rangeRef.current = { start, end };
  }, [start, end]);

  useEffect(() => {
    if (!player || isBusy) return;
    const { video } = player;
    colorsRef.current ??= { player, start: rangeRef.current.start };
    if (colorsRef.current.player !== player) {
      colorsRef.current = { player, start: rangeRef.current.start };
    }

    const handleSeeked = () => {
      const target = rangeRef.current.start;
      const isAtStart = Math.abs(video.currentTime - target) < START_TOLERANCE;
      if (!isAtStart && video.paused) {
        moveVideo(video, target);
        return;
      }
      showFrame(player);
      if (isAtStart && colorsRef.current?.start !== target) {
        colorsRef.current = { player, start: target };
        useLacunaStore.getState().setMediaColors(extractColors(player.frame));
      }
    };

    video.addEventListener("seeked", handleSeeked);
    return () => video.removeEventListener("seeked", handleSeeked);
  }, [player, isBusy]);

  useEffect(() => {
    if (!player || isBusy || player.video.seeking) return;
    if (Math.abs(player.video.currentTime - start) > START_TOLERANCE) {
      moveVideo(player.video, start);
    }
  }, [player, isBusy, start]);

  useEffect(() => {
    if (!player || isBusy || !isPlaying) return;
    const { video } = player;
    let animationId = 0;
    let lastDraw = 0;
    let lastTime = -1;
    let isActive = true;

    const resume = () => {
      video.play().catch((error: unknown) => {
        const isBlocked =
          error instanceof DOMException && error.name === "NotAllowedError";
        if (isActive && isBlocked) setChoice({ player, isPlaying: false });
      });
    };

    const tick = (now: number) => {
      animationId = requestAnimationFrame(tick);
      if (video.seeking) return;

      const { start: from, end: to } = rangeRef.current;
      const isOutside =
        video.ended ||
        video.currentTime >= to ||
        video.currentTime < from - START_TOLERANCE;
      if (isOutside) {
        moveVideo(video, from);
        if (video.paused) resume();
        return;
      }
      if (now - lastDraw < FRAME_INTERVAL || video.currentTime === lastTime) {
        return;
      }
      lastDraw = now;
      lastTime = video.currentTime;
      showFrame(player);
    };

    const handleVisibility = () => {
      if (!document.hidden && video.paused) resume();
    };

    resume();
    animationId = requestAnimationFrame(tick);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      isActive = false;
      cancelAnimationFrame(animationId);
      document.removeEventListener("visibilitychange", handleVisibility);
      video.pause();
    };
  }, [player, isBusy, isPlaying]);

  return {
    hasClip: clip !== null,
    isDisabled: isBusy || player === null,
    isPlaying,
    togglePlayback: () => {
      if (player) setChoice({ player, isPlaying: !isPlaying });
    },
  };
};
