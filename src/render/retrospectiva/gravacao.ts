import {
  getCaption,
  VIDEO_SIZE,
  type RetrospectiveScene,
} from "../../constants/retrospectiva";
import { getSeason } from "../../constants/temporada";
import { keepCanvasActive, type VideoRecipe } from "../../utils/gravacao";
import { loadFonts } from "../fontes";
import { drawRetrospective, obterDuracaoCicloMs } from "./index";
import { getStep } from "./tempo";

export const createRetrospectiveRecipe = (
  scene: RetrospectiveScene,
): VideoRecipe => ({
  ...VIDEO_SIZE,
  duration: obterDuracaoCicloMs(scene),
  getFileName: () => getSeason().fileName,
  open: async (context) => {
    await loadFonts(
      scene.font,
      `${scene.leftText}${scene.rightText}${getCaption(scene)}`,
    );
    let lastStep = -1;

    return {
      drawFrame: (time) => {
        const step = getStep(scene, time);
        if (step === lastStep) {
          keepCanvasActive(context);
          return;
        }
        lastStep = step;
        drawRetrospective(context, scene, time);
      },
    };
  },
});
