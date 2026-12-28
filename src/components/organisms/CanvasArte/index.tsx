import React from "react";
import styled from "styled-components";
import { PLACEHOLDER_TEXT } from "../../../constants/composicao";
import { useCanvasDaArte } from "../../../hooks/useCanvasDaArte";
import { useReproducaoDoClipe } from "../../../hooks/useReproducaoDoClipe";
import { BotaoDeReproducao } from "../BotaoDeReproducao";
import { SHORT_SCREEN } from "../../../styles/mobile";
import { CarregamentoDeMidia } from "../CarregamentoDeMidia";
import { EtiquetaDeExemplo } from "../EtiquetaDeExemplo";
import { IndicadorDeZoom } from "../IndicadorDeZoom";

interface CanvasArteProps {
  margin: string;
}

const Stage = styled.div<{ $margin: string; $hasClip: boolean }>`
  position: absolute;
  inset: ${({ $margin }) => $margin};
  display: flex;
  align-items: center;
  justify-content: center;

  ${SHORT_SCREEN} {
    ${({ $hasClip }) => $hasClip && "inset: 12px 56px;"}
  }
`;

const Frame = styled.div`
  position: relative;
  flex-shrink: 0;
`;

const Canvas = styled.canvas<{ $isInteractive: boolean }>`
  display: block;
  box-shadow: 0 10px 40px rgba(20, 20, 22, 0.14);
  touch-action: ${({ $isInteractive }) => ($isInteractive ? "none" : "auto")};
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
`;

export const CanvasArte: React.FC<CanvasArteProps> = ({ margin }) => {
  const { hasClip, isDisabled, isPlaying, togglePlayback } =
    useReproducaoDoClipe();
  const {
    containerRef,
    canvasRef,
    text,
    showsExample,
    isEnabled,
    cursor,
    handlers,
  } = useCanvasDaArte(isPlaying && !isDisabled);
  const label = showsExample ? "Composição de exemplo" : "Prévia da arte";

  return (
    <>
      <Stage ref={containerRef} $margin={margin} $hasClip={hasClip}>
        <Frame>
          <Canvas
            ref={canvasRef}
            width={0}
            height={0}
            $isInteractive={isEnabled}
            style={{ cursor }}
            {...handlers}
            role="img"
            aria-label={`${label}: ${text.trim() || PLACEHOLDER_TEXT}`}
          />
          <EtiquetaDeExemplo />
          <IndicadorDeZoom />
        </Frame>
      </Stage>
      {hasClip && (
        <BotaoDeReproducao
          isPlaying={isPlaying}
          isDisabled={isDisabled}
          onToggle={togglePlayback}
        />
      )}
      <CarregamentoDeMidia />
    </>
  );
};
