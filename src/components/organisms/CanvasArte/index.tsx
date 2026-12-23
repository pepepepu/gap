import React from "react";
import styled from "styled-components";
import { PLACEHOLDER_TEXT } from "../../../constants/composicao";
import { useCanvasDaArte } from "../../../hooks/useCanvasDaArte";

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

const Canvas = styled.canvas`
  display: block;
  flex-shrink: 0;
  box-shadow: 0 10px 40px rgba(20, 20, 22, 0.14);
`;

export const CanvasArte: React.FC<CanvasArteProps> = ({ margin }) => {
  const { containerRef, canvasRef, text } = useCanvasDaArte();

  return (
    <Stage ref={containerRef} $margin={margin}>
      <Canvas
        ref={canvasRef}
        width={0}
        height={0}
        role="img"
        aria-label={`Prévia da arte: ${text.trim() || PLACEHOLDER_TEXT}`}
      />
    </Stage>
  );
};
