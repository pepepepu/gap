import React, { useCallback, useRef } from "react";
import styled, { css } from "styled-components";
import {
  useTrilhaDeTrecho,
  type TrimTrackOptions,
} from "../../../hooks/useTrilhaDeTrecho";
import type { Trim } from "../../../constants/clipe";
import { THUMBNAIL_COUNT } from "../../../utils/miniaturas";
import { formatClock, formatSeconds } from "../../../utils/tempo";
import { getTargetTime, type TrimTarget } from "../../../utils/trilha";

const HANDLE_WIDTH = 14;

const Container = styled.div<{ $isCompact: boolean }>`
  display: flex;
  flex-direction: column;
  gap: ${({ $isCompact }) => ($isCompact ? 6 : 8)}px;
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

const Track = styled.div<{ $isDisabled: boolean; $isCompact: boolean }>`
  position: relative;
  height: ${({ $isCompact }) => ($isCompact ? 48 : 56)}px;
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
  contain: layout style;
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
    inset: 32% 6px;
    background-color: ${({ theme }) => theme.colors.ink};
  }

  &:focus-visible {
    z-index: 1;
  }
`;

interface MiniaturasProps {
  canvas: HTMLCanvasElement | null;
}

const Miniaturas: React.FC<MiniaturasProps> = ({ canvas }) => {
  const attach = useCallback(
    (container: HTMLDivElement) => {
      if (canvas) container.replaceChildren(canvas);
      return () => container.replaceChildren();
    },
    [canvas],
  );

  return <Frames ref={attach} aria-hidden="true" />;
};

interface TrilhaDeTrechoProps extends TrimTrackOptions {
  color: string;
  filmstrip: HTMLCanvasElement | null;
  summary?: string;
  isCompact?: boolean;
  children?: React.ReactNode;
}

const TARGETS: TrimTarget[] = ["janela", "inicio", "fim"];

export const TrilhaDeTrecho: React.FC<TrilhaDeTrechoProps> = ({
  color,
  filmstrip,
  summary,
  isCompact = false,
  children,
  ...options
}) => {
  const railRef = useRef<HTMLDivElement>(null);
  const beforeRef = useRef<HTMLDivElement>(null);
  const afterRef = useRef<HTMLDivElement>(null);
  const selectionRef = useRef<HTMLDivElement>(null);
  const rangeRef = useRef<HTMLSpanElement>(null);
  const lengthRef = useRef<HTMLSpanElement>(null);

  const paint = (trim: Trim, duration: number) => {
    const { start, length } = trim;
    const end = start + length;
    const left = `${(start / duration) * 100}%`;
    const right = `${(1 - end / duration) * 100}%`;
    const rail = railRef.current;
    const selection = selectionRef.current;
    if (!rail || !selection) return;
    if (beforeRef.current) beforeRef.current.style.width = left;
    if (afterRef.current) afterRef.current.style.width = right;
    selection.style.left = left;
    selection.style.right = right;
    if (rangeRef.current) {
      rangeRef.current.textContent = `${formatClock(start)} – ${formatClock(end)}`;
    }
    if (lengthRef.current) {
      lengthRef.current.textContent = summary ?? formatSeconds(length * 1000);
    }
    TARGETS.forEach((target) => {
      const time = getTargetTime(target, trim);
      const slider = rail.querySelector(`[data-alvo="${target}"]`);
      slider?.setAttribute("aria-valuenow", String(Number(time.toFixed(1))));
      slider?.setAttribute("aria-valuetext", formatClock(time));
    });
  };

  const { trackHandlers, getSliderProps } = useTrilhaDeTrecho(
    options,
    railRef,
    paint,
  );
  const { isDisabled } = options;

  return (
    <Container $isCompact={isCompact}>
      <Readout>
        <span ref={rangeRef} />
        <span ref={lengthRef} />
      </Readout>
      <Track
        $isDisabled={isDisabled}
        $isCompact={isCompact}
        role="group"
        aria-label="Trecho do vídeo"
        aria-disabled={isDisabled}
        {...trackHandlers}
      >
        <Rail ref={railRef}>
          <Miniaturas canvas={filmstrip} />
          <ShadeBefore ref={beforeRef} />
          <ShadeAfter ref={afterRef} />
          {children}
          <Selection
            ref={selectionRef}
            $color={color}
            {...getSliderProps("janela", "Posição do trecho")}
          >
            <Handle
              $color={color}
              $side="right"
              {...getSliderProps("inicio", "Início")}
            />
            <Handle
              $color={color}
              $side="left"
              {...getSliderProps("fim", "Fim")}
            />
          </Selection>
        </Rail>
      </Track>
    </Container>
  );
};
