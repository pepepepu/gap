import React from "react";
import { VIDEO_SIZE } from "../../../constants/retrospectiva";
import type { FramingTarget } from "../../../hooks/useGestosDaMidia";
import { usePalcoRetrospectiva } from "../../../hooks/usePalcoRetrospectiva";
import { useTemporada } from "../../../hooks/useTemporada";
import {
  selectFocusedPhoto,
  useRetrospectivaStore,
} from "../../../store/useRetrospectivaStore";
import { Icone } from "../../atoms";
import { BotaoDoPalco, Palco } from "../Palco";

const { getState } = useRetrospectivaStore;

const FRAMING_TARGET: FramingTarget = {
  getPhoto: () => selectFocusedPhoto(getState()),
  setFraming: (framing) => {
    const { focusId, setFraming } = getState();
    if (focusId !== null) setFraming(focusId, framing);
  },
};

interface PalcoRetrospectivaProps {
  isSuspended: boolean;
}

export const PalcoRetrospectiva: React.FC<PalcoRetrospectivaProps> = ({
  isSuspended,
}) => {
  const season = useTemporada();
  const { canvasRef, gapRef, isPlaying, canPlay, togglePlayback } =
    usePalcoRetrospectiva(isSuspended);
  const canFrame = useRetrospectivaStore(
    (state) => selectFocusedPhoto(state) !== null && state.processing === null,
  );
  const leftText = useRetrospectivaStore((state) => state.leftText);
  const rightText = useRetrospectivaStore((state) => state.rightText);
  const label = isPlaying ? "Pausar" : "Reproduzir";

  return (
    <Palco
      canvasRef={canvasRef}
      gapRef={gapRef}
      target={FRAMING_TARGET}
      isEnabled={canFrame}
      size={VIDEO_SIZE}
      label={`${season.previewLabel}: ${leftText} ${rightText}`}
    >
      {canPlay && (
        <BotaoDoPalco
          isSquare
          aria-label={label}
          title={label}
          disabled={isSuspended}
          onClick={togglePlayback}
        >
          <Icone name={isPlaying ? "pausar" : "reproduzir"} />
        </BotaoDoPalco>
      )}
    </Palco>
  );
};
