import React from "react";
import { RETROSPECTIVE_MODE } from "../../../constants/modos";
import {
  SAMPLE_LIMITS,
  type RetrospectivePhoto,
} from "../../../constants/retrospectiva";
import { useTrechoDoVideo } from "../../../hooks/useTrechoDoVideo";
import { useRetrospectivaStore } from "../../../store/useRetrospectivaStore";
import { TrilhaDeTrecho } from "../TrilhaDeTrecho";

const WINDOW_REACH = 28;

interface TrechoDoVideoProps {
  photo: RetrospectivePhoto;
}

export const TrechoDoVideo: React.FC<TrechoDoVideoProps> = ({ photo }) => {
  const isBusy = useRetrospectivaStore((state) => state.processing !== null);
  const { isReady, filmstrip, trim, preview, apply } = useTrechoDoVideo(photo);
  if (!photo.clip || !trim) return null;

  const { duration } = photo.clip;
  const isTooShort = duration <= SAMPLE_LIMITS.min;

  return (
    <TrilhaDeTrecho
      clip={{ ...trim, duration }}
      color={RETROSPECTIVE_MODE.color}
      filmstrip={filmstrip}
      summary={isTooShort ? "Vídeo inteiro" : undefined}
      isCompact
      isDisabled={isBusy || !isReady || isTooShort}
      limits={SAMPLE_LIMITS}
      windowReach={WINDOW_REACH}
      onMove={preview}
      onRelease={() => void apply()}
    />
  );
};
