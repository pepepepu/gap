import { useEffect, useRef, useState } from "react";
import { publishFrame } from "../render/quadro";
import {
  selectClip,
  selectIsBusy,
  useLacunaStore,
} from "../store/useLacunaStore";
import { copyVideoFrame, moveVideo, type ClipPlayer } from "../utils/clipe";
import { extractColors } from "../utils/paleta";
import { playRange, START_TOLERANCE } from "../utils/reproducao";

const TARGET_TOLERANCE = 0.02;

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const showFrame = (player: ClipPlayer) => {
  copyVideoFrame(player, player.frame);
  publishFrame(player.frame);
};

export const useReproducaoDoClipe = () => {
  const clip = useLacunaStore(selectClip);
  const isBusy = useLacunaStore(selectIsBusy);
  const player = clip?.player ?? null;
  const start = clip?.start ?? 0;
  const end = start + (clip?.length ?? 0);
  const scrubTime = useLacunaStore((state) => state.scrubTime);
  const isScrubbing = scrubTime !== null;
  const target = scrubTime ?? start;
  const [choice, setChoice] = useState<{
    player: ClipPlayer;
    isPlaying: boolean;
  } | null>(null);
  const isPlaying =
    player !== null &&
    (choice?.player === player ? choice.isPlaying : !prefersReducedMotion());

  const rangeRef = useRef({ start, end });
  const targetRef = useRef(target);
  const requestedRef = useRef<number | null>(null);
  const colorsRef = useRef<{ player: ClipPlayer; start: number } | null>(null);

  useEffect(() => {
    rangeRef.current = { start, end };
    targetRef.current = target;
  }, [start, end, target]);

  useEffect(() => {
    if (!player || isBusy) return;
    const { video } = player;
    requestedRef.current = null;
    if (colorsRef.current?.player !== player) {
      colorsRef.current = { player, start: rangeRef.current.start };
    }

    const handleSeeked = () => {
      showFrame(player);
      const currentTarget = targetRef.current;
      const isAtTarget =
        Math.abs(video.currentTime - currentTarget) < TARGET_TOLERANCE;
      const isNewTarget = requestedRef.current !== currentTarget;
      if (!isAtTarget && isNewTarget && video.paused) {
        requestedRef.current = currentTarget;
        moveVideo(video, currentTarget);
        return;
      }
      const isScrubbing = useLacunaStore.getState().scrubTime !== null;
      const { start: from } = rangeRef.current;
      const isAtStart = Math.abs(video.currentTime - from) < START_TOLERANCE;
      if (isAtStart && !isScrubbing && colorsRef.current?.start !== from) {
        colorsRef.current = { player, start: from };
        useLacunaStore.getState().setMediaColors(extractColors(player.frame));
      }
    };

    video.addEventListener("seeked", handleSeeked);
    return () => video.removeEventListener("seeked", handleSeeked);
  }, [player, isBusy]);

  useEffect(() => {
    if (!player || isBusy || player.video.seeking) return;
    if (Math.abs(player.video.currentTime - target) > TARGET_TOLERANCE) {
      requestedRef.current = target;
      moveVideo(player.video, target);
    }
  }, [player, isBusy, target]);

  useEffect(() => {
    if (!player || isBusy || isScrubbing || !isPlaying) return;
    return playRange(player.video, {
      getRange: () => rangeRef.current,
      onFrame: () => showFrame(player),
      onBlocked: () => setChoice({ player, isPlaying: false }),
    });
  }, [player, isBusy, isScrubbing, isPlaying]);

  return {
    hasClip: clip !== null,
    isMoving: isPlaying && !isBusy && !isScrubbing,
    isDisabled: isBusy || player === null,
    isPlaying,
    togglePlayback: () => {
      if (player) setChoice({ player, isPlaying: !isPlaying });
    },
  };
};
