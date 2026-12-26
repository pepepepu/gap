import React, { useState } from "react";
import styled from "styled-components";
import { STORY_MARGINS, VIDEO_SIZE } from "../../../constants/retrospectiva";
import { usePalcoRetrospectiva } from "../../../hooks/usePalcoRetrospectiva";
import { useRetrospectivaStore } from "../../../store/useRetrospectivaStore";
import { onMobile } from "../../../styles/mobile";
import { Button, Icone } from "../../atoms";

const Stage = styled.div`
  position: absolute;
  inset: 48px;
  display: flex;
  align-items: center;
  justify-content: center;

  ${onMobile} {
    inset: 12px;
  }
`;

const Canvas = styled.canvas`
  display: block;
  max-width: 100%;
  max-height: 100%;
  outline: 1px solid ${({ theme }) => theme.colors.border};
`;

const Guide = styled.svg`
  position: absolute;
  inset: 0;
  margin: auto;
  width: 100%;
  height: 100%;
  max-width: ${VIDEO_SIZE.width}px;
  max-height: ${VIDEO_SIZE.height}px;
  pointer-events: none;

  rect {
    fill: ${({ theme }) => theme.colors.ink};
    fill-opacity: 0.38;
  }

  path {
    fill: none;
    stroke: ${({ theme }) => theme.colors.cyan};
    stroke-width: 1px;
    vector-effect: non-scaling-stroke;
  }

  text {
    fill: ${({ theme }) => theme.colors.surface};
    font-family: ${({ theme }) => theme.fonts.body};
    font-size: 40px;
    text-anchor: middle;
  }
`;

const StageActions = styled.div`
  position: absolute;
  right: 16px;
  bottom: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;

  ${onMobile} {
    right: max(8px, env(safe-area-inset-right));
    bottom: 12px;
  }
`;

const GuiaStory: React.FC = () => {
  const { width, height } = VIDEO_SIZE;
  const { top, bottom, side } = STORY_MARGINS;
  const safeHeight = height - top - bottom;

  return (
    <Guide viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <rect width={width} height={top} />
      <rect y={height - bottom} width={width} height={bottom} />
      <rect y={top} width={side} height={safeHeight} />
      <rect x={width - side} y={top} width={side} height={safeHeight} />
      <path d={`M${side} ${top}H${width - side}V${height - bottom}H${side}Z`} />
      <text x={width / 2} y={top / 2 + 14}>
        perfil e progresso
      </text>
      <text x={width / 2} y={height - bottom / 2 + 14}>
        resposta e legenda
      </text>
    </Guide>
  );
};

interface PalcoRetrospectivaProps {
  isSuspended: boolean;
}

export const PalcoRetrospectiva: React.FC<PalcoRetrospectivaProps> = ({
  isSuspended,
}) => {
  const { canvasRef, isPlaying, togglePlayback } =
    usePalcoRetrospectiva(isSuspended);
  const [hasGuide, setHasGuide] = useState(false);
  const leftText = useRetrospectivaStore((state) => state.leftText);
  const rightText = useRetrospectivaStore((state) => state.rightText);
  const label = isPlaying ? "Pausar" : "Reproduzir";

  return (
    <>
      <Stage>
        <Canvas
          ref={canvasRef}
          width={VIDEO_SIZE.width}
          height={VIDEO_SIZE.height}
          role="img"
          aria-label={`Prévia da retrospectiva: ${leftText} ${rightText}`}
        />
        {hasGuide && <GuiaStory />}
      </Stage>
      <StageActions>
        <Button
          variant={hasGuide ? "primary" : "secondary"}
          isSquare
          aria-label="Guia Story"
          title="Guia Story"
          aria-pressed={hasGuide}
          onClick={() => setHasGuide((current) => !current)}
        >
          <Icone name="guia" />
        </Button>
        <Button
          isSquare
          aria-label={label}
          title={label}
          onClick={togglePlayback}
        >
          <Icone name={isPlaying ? "pausar" : "reproduzir"} />
        </Button>
      </StageActions>
    </>
  );
};
