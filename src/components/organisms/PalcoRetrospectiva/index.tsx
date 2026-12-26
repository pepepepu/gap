import React from "react";
import styled from "styled-components";
import { VIDEO_SIZE } from "../../../constants/retrospectiva";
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

const PlaybackButton = styled(Button)`
  position: absolute;
  right: 16px;
  bottom: 16px;

  ${onMobile} {
    right: max(8px, env(safe-area-inset-right));
    bottom: 12px;
  }
`;

export const PalcoRetrospectiva: React.FC = () => {
  const { canvasRef, isPlaying, togglePlayback } = usePalcoRetrospectiva();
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
      </Stage>
      <PlaybackButton
        isSquare
        aria-label={label}
        title={label}
        onClick={togglePlayback}
      >
        <Icone name={isPlaying ? "pausar" : "reproduzir"} />
      </PlaybackButton>
    </>
  );
};
