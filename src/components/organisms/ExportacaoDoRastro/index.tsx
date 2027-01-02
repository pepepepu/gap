import React, { useState } from "react";
import { createTraceRecipe } from "../../../render/rastro/gravacao";
import {
  selectMedia,
  selectTraceScene,
  useRastroStore,
} from "../../../store/useRastroStore";
import { ExportacaoDeVideo } from "../ExportacaoDeVideo";

const closeExport = () => useRastroStore.getState().finishProcessing("video");

const createRecipe = () => {
  const state = useRastroStore.getState();
  const media = selectMedia(state);
  if (!media || !state.map) return null;
  return createTraceRecipe(
    media.player,
    media,
    state.map,
    selectTraceScene(state),
  );
};

export const ExportacaoDoRastro: React.FC = () => {
  const [recipe] = useState(createRecipe);

  return (
    recipe && (
      <ExportacaoDeVideo
        recipe={recipe}
        label="Vídeo do rastro"
        onClose={closeExport}
      />
    )
  );
};
