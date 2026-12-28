import React, { useEffect, useRef } from "react";
import styled from "styled-components";
import { GALLERY_MODE, LIVE_MODE } from "../../../constants/modos";
import {
  selectClip,
  selectIsBusy,
  useLacunaStore,
} from "../../../store/useLacunaStore";
import type { ClipPlayer, VideoClip } from "../../../utils/clipe";
import { TrilhaDeTrecho } from "../TrilhaDeTrecho";

const Playhead = styled.div`
  position: absolute;
  inset: 0 auto 0 0;
  width: 100%;
  pointer-events: none;

  &::after {
    content: "";
    position: absolute;
    inset: 0 auto 0 -1px;
    width: 2px;
    background-color: ${({ theme }) => theme.colors.surface};
    outline: 1px solid ${({ theme }) => theme.colors.ink};
  }
`;

interface AgulhaProps {
  player: ClipPlayer;
  clip: VideoClip;
}

const Agulha: React.FC<AgulhaProps> = ({ player, clip }) => {
  const playheadRef = useRef<HTMLDivElement>(null);
  const { duration, start, length } = clip;

  useEffect(() => {
    let animationId = 0;
    const move = () => {
      animationId = requestAnimationFrame(move);
      const time = Math.min(
        start + length,
        Math.max(start, player.video.currentTime),
      );
      if (playheadRef.current) {
        playheadRef.current.style.transform = `translateX(${(time / duration) * 100}%)`;
      }
    };
    move();
    return () => cancelAnimationFrame(animationId);
  }, [player, duration, start, length]);

  return <Playhead ref={playheadRef} data-agulha="" />;
};

const stopScrub = () => useLacunaStore.getState().setScrubTime(null);

export const ControleTrecho: React.FC = () => {
  const clip = useLacunaStore(selectClip);
  const isBusy = useLacunaStore(selectIsBusy);
  const isLive = useLacunaStore((state) => state.screen === "live");
  const isScrubbing = useLacunaStore((state) => state.scrubTime !== null);
  const setTrim = useLacunaStore((state) => state.setTrim);
  const setScrubTime = useLacunaStore((state) => state.setScrubTime);
  const player = clip?.player ?? null;
  const filmstrip = useLacunaStore((state) =>
    state.filmstrip?.player === player ? state.filmstrip?.canvas : null,
  );

  useEffect(() => stopScrub, []);

  if (!clip) return null;
  const isDisabled = isBusy || player === null;

  return (
    <TrilhaDeTrecho
      clip={clip}
      color={(isLive ? LIVE_MODE : GALLERY_MODE).color}
      filmstrip={filmstrip ?? null}
      isDisabled={isDisabled}
      onMove={(trim, time) => {
        setTrim(trim);
        setScrubTime(time);
      }}
      onRelease={stopScrub}
    >
      {player && !isDisabled && !isScrubbing && (
        <Agulha player={player} clip={clip} />
      )}
    </TrilhaDeTrecho>
  );
};
