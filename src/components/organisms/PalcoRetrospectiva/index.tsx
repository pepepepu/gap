import React, { useRef } from "react";
import styled from "styled-components";
import { VIDEO_SIZE } from "../../../constants/retrospectiva";
import { useGestosDaMidia } from "../../../hooks/useGestosDaMidia";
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

const GestureArea = styled.div<{ $isEnabled: boolean; $isPanning: boolean }>`
  position: absolute;
  inset: 0;
  cursor: ${({ $isEnabled, $isPanning }) =>
    $isPanning ? "grabbing" : $isEnabled ? "grab" : "default"};
  touch-action: ${({ $isEnabled }) => ($isEnabled ? "none" : "auto")};
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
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
  const stageRef = useRef<HTMLDivElement>(null);
  const { canvasRef, gapRef, isPlaying, canPlay, togglePlayback } =
    usePalcoRetrospectiva(isSuspended);
  const { isEnabled, isPanning, handlers } = useGestosDaMidia(
    stageRef,
    canvasRef,
    gapRef,
  );
  const leftText = useRetrospectivaStore((state) => state.leftText);
  const rightText = useRetrospectivaStore((state) => state.rightText);
  const label = isPlaying ? "Pausar" : "Reproduzir";

  return (
    <>
      <GestureArea
        ref={stageRef}
        $isEnabled={isEnabled}
        $isPanning={isPanning}
        data-gestos={isEnabled}
        {...handlers}
      >
        <Stage>
          <Canvas
            ref={canvasRef}
            width={VIDEO_SIZE.width}
            height={VIDEO_SIZE.height}
            role="img"
            aria-label={`${season.previewLabel}: ${leftText} ${rightText}`}
          />
        </Stage>
      </GestureArea>
      {canPlay && (
        <PlaybackButton
          isSquare
          aria-label={label}
          title={label}
          disabled={isSuspended}
          onClick={togglePlayback}
        >
          <Icone name={isPlaying ? "pausar" : "reproduzir"} />
        </PlaybackButton>
      )}
    </>
  );
};
