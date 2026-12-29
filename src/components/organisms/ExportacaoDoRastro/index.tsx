import React, { useState } from "react";
import {
  createExampleRecipe,
  createTraceRecipe,
} from "../../../render/rastro/gravacao";
import {
  selectTraceScene,
  useRastroStore,
} from "../../../store/useRastroStore";
import { ExportacaoDeVideo } from "../ExportacaoDeVideo";

const closeExport = () => useRastroStore.getState().finishProcessing("video");

const createRecipe = () => {
  const state = useRastroStore.getState();
  const { clip, map } = state;
  if (!map) return null;
  const scene = selectTraceScene(state);
  return clip
    ? createTraceRecipe(clip.player.video, clip, map, scene)
    : createExampleRecipe(map, scene);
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
