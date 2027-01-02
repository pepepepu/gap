import {
  getCaption,
  VIDEO_SIZE,
  type RetrospectiveScene,
} from "../../constants/retrospectiva";
import { getSeason } from "../../constants/temporada";
import { keepCanvasActive, type VideoRecipe } from "../../utils/gravacao";
import { loadFonts } from "../fontes";
import { drawRetrospective, obterDuracaoCicloMs } from "./index";
import { getFrameKey } from "./tempo";

export const createRetrospectiveRecipe = (
  scene: RetrospectiveScene,
): VideoRecipe => ({
  ...VIDEO_SIZE,
  duration: obterDuracaoCicloMs(scene),
  getFileName: () =>
    scene.model === "calendar" ? "gap-calendario" : getSeason().fileName,
  open: async (context) => {
    await loadFonts(
      scene.font,
      `${scene.leftText}${scene.rightText}${getCaption(scene)}`,
    );
    let lastKey = "";

    return {
      drawFrame: (time) => {
        const key = getFrameKey(scene, time);
        if (key === lastKey) {
          keepCanvasActive(context);
          return;
        }
        lastKey = key;
        drawRetrospective(context, scene, time);
      },
    };
  },
});
