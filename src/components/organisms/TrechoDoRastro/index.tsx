import React, { useEffect, useRef, useState } from "react";
import { CLIP_LIMITS, isSameTrim, type Trim } from "../../../constants/clipe";
import { TRACE_MODE } from "../../../constants/modos";
import { applyTraceTrim } from "../../../hooks/analiseDoRastro";
import { useMobile } from "../../../hooks/useMobile";
import { useRastroStore, type TraceClip } from "../../../store/useRastroStore";
import { createScrubber, type Scrubber } from "../../../utils/varredura";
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
  const [draft, setDraft] = useState<Trim | null>(null);
  const draftRef = useRef<Trim | null>(null);
  const scrubberRef = useRef<Scrubber | null>(null);

  useEffect(() => {
    const scrubber = createScrubber(player, () => undefined);
    scrubberRef.current = scrubber;
    return () => {
      scrubber.dispose();
      scrubberRef.current = null;
      setIsScrubbing(false);
    };
  }, [player, setIsScrubbing]);

  const updateDraft = (trim: Trim | null) => {
    draftRef.current = trim;
    setDraft(trim);
  };

  const release = async () => {
    const trim = draftRef.current;
    if (!trim) return;
    draftRef.current = null;
    scrubberRef.current?.stop();
    if (!isSameTrim(trim, { start, length })) await applyTraceTrim(trim);
    setDraft(null);
    setIsScrubbing(false);
  };

  const track = (
    <TrilhaDeTrecho
      clip={{ start, length, ...draft, duration }}
      color={TRACE_MODE.color}
      filmstrip={filmstrip}
      isCompact
      isDisabled={isBusy || duration <= CLIP_LIMITS.min}
      limits={CLIP_LIMITS}
      windowReach={WINDOW_REACH}
      onMove={(trim, time) => {
        setIsScrubbing(true);
        updateDraft(trim);
        scrubberRef.current?.seek(time);
      }}
      onRelease={() => void release()}
    />
  );

  return isMobile ? track : <Grupo label="Trecho">{track}</Grupo>;
};
