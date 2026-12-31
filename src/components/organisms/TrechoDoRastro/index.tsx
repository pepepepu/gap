import React, { useEffect, useRef } from "react";
import { CLIP_LIMITS, isSameTrim, type Trim } from "../../../constants/clipe";
import { TRACE_MODE } from "../../../constants/modos";
import { applyTraceTrim } from "../../../hooks/analiseDoRastro";
import { useMobile } from "../../../hooks/useMobile";
import { useRastroStore, type TraceClip } from "../../../store/useRastroStore";
import { createSeekQueue, type SeekQueue } from "../../../utils/filaDeBusca";
import { Grupo } from "../../molecules";
import { TrilhaDeTrecho } from "../TrilhaDeTrecho";

const WINDOW_REACH = 28;

interface TrechoDoRastroProps {
  clip: TraceClip;
}

export const TrechoDoRastro: React.FC<TrechoDoRastroProps> = ({ clip }) => {
  const { player, duration, start, length, filmstrip } = clip;
  const isMobile = useMobile();
  const isBusy = useRastroStore((state) => state.processing !== null);
  const setIsScrubbing = useRastroStore((state) => state.setIsScrubbing);
  const queueRef = useRef<SeekQueue | null>(null);

  useEffect(() => {
    const queue = createSeekQueue(player.video, () => undefined);
    queueRef.current = queue;
    return () => {
      queue.dispose();
      queueRef.current = null;
      setIsScrubbing(false);
    };
  }, [player, setIsScrubbing]);

  const release = async (trim: Trim) => {
    queueRef.current?.stop();
    if (!isSameTrim(trim, { start, length })) await applyTraceTrim(trim);
    setIsScrubbing(false);
  };

  const track = (
    <TrilhaDeTrecho
      clip={clip}
      color={TRACE_MODE.color}
      filmstrip={filmstrip}
      isCompact
      isDisabled={isBusy || duration <= CLIP_LIMITS.min}
      limits={CLIP_LIMITS}
      windowReach={WINDOW_REACH}
      onScrub={(time) => {
        setIsScrubbing(true);
        queueRef.current?.seek(time);
      }}
      onRelease={release}
    />
  );

  return isMobile ? track : <Grupo label="Trecho">{track}</Grupo>;
};
