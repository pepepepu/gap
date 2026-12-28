import React, { useState } from "react";
import { useTemporada } from "../../../hooks/useTemporada";
import { createRetrospectiveRecipe } from "../../../render/retrospectiva/gravacao";
import { getTimeline } from "../../../render/retrospectiva/tempo";
import {
  selectScene,
  useRetrospectivaStore,
} from "../../../store/useRetrospectivaStore";
import { Text } from "../../atoms";
import { ExportacaoDeVideo } from "../ExportacaoDeVideo";

const FAST_CUT_DURATION = 170;

interface ExportacaoDaRetrospectivaProps {
  onClose: () => void;
}

export const ExportacaoDaRetrospectiva: React.FC<
  ExportacaoDaRetrospectivaProps
> = ({ onClose }) => {
  const season = useTemporada();
  const [scene] = useState(() => selectScene(useRetrospectivaStore.getState()));
  const [recipe] = useState(() => createRetrospectiveRecipe(scene));

  return (
    <ExportacaoDeVideo
      recipe={recipe}
      label={season.videoLabel}
      onClose={onClose}
    >
      {getTimeline(scene).stepDuration < FAST_CUT_DURATION && (
        <Text size="0.75rem" color="muted" style={{ lineHeight: 1.4 }}>
          Contém cortes rápidos, que podem incomodar pessoas sensíveis a luzes
          piscantes.
        </Text>
      )}
    </ExportacaoDeVideo>
  );
};
