import React from "react";
import styled from "styled-components";
import { PLACEHOLDER_TEXT } from "../../../constants/composicao";
import { useCanvasDaArte } from "../../../hooks/useCanvasDaArte";
import { SeloLive } from "../ControlesLive";
import { IndicadorDeZoom } from "../IndicadorDeZoom";

interface CanvasArteProps {
  margin: string;
}

const Stage = styled.div<{ $margin: string }>`
  position: absolute;
  inset: ${({ $margin }) => $margin};
  display: flex;
  align-items: center;
  justify-content: center;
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
  const { containerRef, canvasRef, text, isEnabled, cursor, handlers } =
    useCanvasDaArte();

  return (
    <Stage ref={containerRef} $margin={margin}>
      <Frame>
        <Canvas
          ref={canvasRef}
          width={0}
          height={0}
          $isInteractive={isEnabled}
          style={{ cursor }}
          {...handlers}
          role="img"
          aria-label={`Prévia da arte: ${text.trim() || PLACEHOLDER_TEXT}`}
        />
        <IndicadorDeZoom />
        <SeloLive />
      </Frame>
    </Stage>
  );
};
