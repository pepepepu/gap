import React, { useRef, useState } from "react";
import { TRACE_SIZES } from "../../../constants/rastro";
import type { FramingTarget } from "../../../hooks/useGestosDaMidia";
import { usePalcoDoRastro } from "../../../hooks/usePalcoDoRastro";
import type { Area } from "../../../render/geometria";
import { useRastroStore } from "../../../store/useRastroStore";
import { Icone } from "../../atoms";
import { GuiaStory } from "../GuiaStory";
import { BotaoDoPalco, Palco } from "../Palco";

const NO_FRAMING: FramingTarget = {
  getPhoto: () => null,
  setFraming: () => undefined,
};

export const PalcoDoRastro: React.FC = () => {
  const { canvasRef, isPlaying, pickTarget, togglePlayback } =
    usePalcoDoRastro();
  const gapRef = useRef<Area | null>(null);
  const [hasGuide, setHasGuide] = useState(false);
  const format = useRastroStore((state) => state.format);
  const isExample = useRastroStore((state) => state.clip === null);
  const isBusy = useRastroStore((state) => state.processing !== null);
  const canPick = useRastroStore(
    (state) => state.detection === "alvo" && state.processing === null,
  );
  const size = TRACE_SIZES[format];
  const ratio = size.width / size.height;
  const label = isPlaying ? "Pausar" : "Reproduzir";

  return (
    <Palco
      canvasRef={canvasRef}
      gapRef={gapRef}
      target={NO_FRAMING}
      isEnabled={false}
      size={size}
      label={isExample ? "Prévia do rastro: exemplo" : "Prévia do rastro"}
      overlay={format === "9:16" && hasGuide && <GuiaStory />}
      hasClearControls={format === "16:9"}
      onPick={canPick ? pickTarget : undefined}
    >
      {format === "9:16" && (
        <BotaoDoPalco
          isSquare
          ratio={ratio}
          level={1}
          variant={hasGuide ? "primary" : "secondary"}
          aria-label="Guia Story"
          aria-pressed={hasGuide}
          title="Guia Story"
          disabled={isBusy}
          onClick={() => setHasGuide((current) => !current)}
        >
          <Icone name="retrato" />
        </BotaoDoPalco>
      )}
      <BotaoDoPalco
        isSquare
        ratio={ratio}
        aria-label={label}
        title={label}
        disabled={isBusy}
        onClick={togglePlayback}
      >
        <Icone name={isPlaying ? "pausar" : "reproduzir"} />
      </BotaoDoPalco>
    </Palco>
  );
};
