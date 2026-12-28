import React, { useState } from "react";
import { createClipRecipe } from "../../../render/gravacaoDoClipe";
import {
  selectClip,
  selectComposition,
  useLacunaStore,
} from "../../../store/useLacunaStore";
import { ExportacaoDeVideo } from "../ExportacaoDeVideo";

const closeExport = () => useLacunaStore.getState().setProcessing(null);

const createRecipe = () => {
  const state = useLacunaStore.getState();
  const clip = selectClip(state);
  return clip?.player
    ? createClipRecipe(selectComposition(state), clip.player, clip)
    : null;
};

export const ExportacaoDoClipe: React.FC = () => {
  const [recipe] = useState(createRecipe);

  return (
    recipe && (
      <ExportacaoDeVideo
        recipe={recipe}
        label="Vídeo da composição"
        onClose={closeExport}
      />
    )
  );
};
