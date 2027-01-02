import React from "react";
import { VIDEO_SIZE } from "../../../constants/retrospectiva";
import type { FramingTarget } from "../../../hooks/useGestosDaMidia";
import { usePalcoRetrospectiva } from "../../../hooks/usePalcoRetrospectiva";
import { useTemporada } from "../../../hooks/useTemporada";
import type { Point } from "../../../render/geometria";
import { findDayAt } from "../../../render/retrospectiva/calendario";
import {
  selectFocusedPhoto,
  selectScene,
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
  onOpenPhoto: () => void;
}

export const PalcoRetrospectiva: React.FC<PalcoRetrospectivaProps> = ({
  isSuspended,
  onOpenPhoto,
}) => {
  const season = useTemporada();
  const { canvasRef, gapRef, isPlaying, canPlay, togglePlayback } =
    usePalcoRetrospectiva(isSuspended);
  const canFrame = useRetrospectivaStore(
    (state) => selectFocusedPhoto(state) !== null && state.processing === null,
  );
  const leftText = useRetrospectivaStore((state) => state.leftText);
  const rightText = useRetrospectivaStore((state) => state.rightText);
  const canPick = useRetrospectivaStore(
    ({ model, photos, processing, focusId }) =>
      model === "calendar" &&
      photos.length > 0 &&
      processing === null &&
      focusId === null,
  );
  const openDay = (point: Point) => {
    const state = getState();
    const day = findDayAt(selectScene(state), point);
    const photo = state.photos.find((item) => day !== null && item.day === day);
    if (!photo) return;
    state.setFocus(photo.id);
    onOpenPhoto();
  };
  const label = isPlaying ? "Pausar" : "Reproduzir";

  return (
    <Palco
      canvasRef={canvasRef}
      gapRef={gapRef}
      target={FRAMING_TARGET}
      isEnabled={canFrame}
      onPick={canPick ? openDay : undefined}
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
