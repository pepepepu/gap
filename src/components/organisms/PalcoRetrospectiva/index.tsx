import React from "react";
import styled from "styled-components";
import { VIDEO_SIZE } from "../../../constants/retrospectiva";
import { usePalcoRetrospectiva } from "../../../hooks/usePalcoRetrospectiva";
import { useTemporada } from "../../../hooks/useTemporada";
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
  right: max(16px, calc(50% - (100cqh - 96px) * 9 / 32 - 60px));
  bottom: 48px;

  ${onMobile} {
    right: 8px;
    right: max(8px, calc(50% - (100cqh - 24px) * 9 / 32 - 56px));
    bottom: 12px;
  }
`;

interface PalcoRetrospectivaProps {
  isSuspended: boolean;
}

export const PalcoRetrospectiva: React.FC<PalcoRetrospectivaProps> = ({
  isSuspended,
}) => {
  const season = useTemporada();
  const { canvasRef, isPlaying, togglePlayback } =
    usePalcoRetrospectiva(isSuspended);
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
          aria-label={`${season.previewLabel}: ${leftText} ${rightText}`}
        />
      </Stage>
      <PlaybackButton
        isSquare
        aria-label={label}
        title={label}
        disabled={isSuspended}
        onClick={togglePlayback}
      >
        <Icone name={isPlaying ? "pausar" : "reproduzir"} />
      </PlaybackButton>
    </>
  );
};
