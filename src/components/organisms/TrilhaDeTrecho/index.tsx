import React, { useCallback, useEffect, useRef } from "react";
import styled, { css } from "styled-components";
import { GALLERY_MODE, LIVE_MODE } from "../../../constants/modos";
import { useTrilhaDeTrecho } from "../../../hooks/useTrilhaDeTrecho";
import { useLacunaStore } from "../../../store/useLacunaStore";
import type { ClipPlayer, VideoClip } from "../../../utils/clipe";
import { THUMBNAIL_COUNT } from "../../../utils/miniaturas";
import { formatClock, formatSeconds } from "../../../utils/tempo";
import type { TrimTarget } from "../../../utils/trilha";

const HANDLE_WIDTH = 14;

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const Readout = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.8125rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
`;

const Track = styled.div<{ $isDisabled: boolean }>`
  position: relative;
  height: 56px;
  padding: 0 ${HANDLE_WIDTH}px;
  background-color: ${({ theme }) => theme.colors.ink};
  cursor: ${({ $isDisabled }) => ($isDisabled ? "not-allowed" : "grab")};
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;

  &:active {
    cursor: ${({ $isDisabled }) => ($isDisabled ? "not-allowed" : "grabbing")};
  }
`;

const Rail = styled.div`
  position: relative;
  height: 100%;
`;

const Frames = styled.div`
  position: absolute;
  inset: 4px 0;
  background-color: ${({ theme }) => theme.colors.border};
  background-image: linear-gradient(
    to right,
    ${({ theme }) => theme.colors.stage} calc(100% - 1px),
    ${({ theme }) => theme.colors.muted} 0
  );
  background-size: calc(100% / ${THUMBNAIL_COUNT}) 100%;

  canvas {
    display: block;
    width: 100%;
    height: 100%;
  }
`;

const shade = css`
  position: absolute;
  top: 0;
  bottom: 0;
  background-color: rgba(20, 20, 22, 0.72);
  pointer-events: none;
`;

const ShadeBefore = styled.div`
  ${shade}
  left: 0;
`;

const ShadeAfter = styled.div`
  ${shade}
  right: 0;
`;

const Selection = styled.div<{ $color: string }>`
  position: absolute;
  top: 0;
  bottom: 0;
  border: solid ${({ $color }) => $color};
  border-width: 4px 0;

  &:focus-visible {
    outline-offset: 4px;
  }
`;

const Handle = styled.div<{ $color: string; $side: "left" | "right" }>`
  position: absolute;
  top: 0;
  bottom: 0;
  width: ${HANDLE_WIDTH}px;
  ${({ $side }) => $side}: 100%;
  background-color: ${({ $color }) => $color};
  cursor: ew-resize;

  &::after {
    content: "";
    position: absolute;
    inset: 18px 6px;
    background-color: ${({ theme }) => theme.colors.ink};
  }

  &:focus-visible {
    z-index: 1;
  }
`;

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

const Miniaturas: React.FC<{ player: ClipPlayer | null }> = ({ player }) => {
  const canvas = useLacunaStore(({ filmstrip }) =>
    filmstrip?.player === player ? filmstrip?.canvas : undefined,
  );
  const attach = useCallback(
    (container: HTMLDivElement) => {
      if (canvas) container.replaceChildren(canvas);
      return () => container.replaceChildren();
    },
    [canvas],
  );

  return <Frames ref={attach} aria-hidden="true" />;
};

interface TrilhaDeTrechoProps {
  clip: VideoClip;
}

export const TrilhaDeTrecho: React.FC<TrilhaDeTrechoProps> = ({ clip }) => {
  const railRef = useRef<HTMLDivElement>(null);
  const isLive = useLacunaStore((state) => state.screen === "live");
  const isScrubbing = useLacunaStore((state) => state.scrubTime !== null);
  const { isDisabled, trackHandlers, getSliderProps } = useTrilhaDeTrecho(
    clip,
    railRef,
  );
  const { color } = isLive ? LIVE_MODE : GALLERY_MODE;
  const { duration, start, length, player } = clip;
  const left = `${(start / duration) * 100}%`;
  const right = `${(1 - (start + length) / duration) * 100}%`;
  const slider = (target: TrimTarget, label: string) =>
    getSliderProps(target, label);

  return (
    <Container>
      <Readout>
        <span>
          {formatClock(start)} – {formatClock(start + length)}
        </span>
        <span>{formatSeconds(length * 1000)}</span>
      </Readout>
      <Track
        $isDisabled={isDisabled}
        role="group"
        aria-label="Trecho do vídeo"
        aria-disabled={isDisabled}
        {...trackHandlers}
      >
        <Rail ref={railRef}>
          <Miniaturas player={player} />
          <ShadeBefore style={{ width: left }} />
          <ShadeAfter style={{ width: right }} />
          {player && !isDisabled && !isScrubbing && (
            <Agulha player={player} clip={clip} />
          )}
          <Selection
            $color={color}
            style={{ left, right }}
            {...slider("janela", "Posição do trecho")}
          >
            <Handle
              $color={color}
              $side="right"
              {...slider("inicio", "Início")}
            />
            <Handle $color={color} $side="left" {...slider("fim", "Fim")} />
          </Selection>
        </Rail>
      </Track>
    </Container>
  );
};
