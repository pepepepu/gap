import type { Trim } from "../constants/clipe";
import type { RetrospectivePhoto } from "../constants/retrospectiva";
import { useLacunaStore } from "../store/useLacunaStore";
import { useRetrospectivaStore } from "../store/useRetrospectivaStore";
import { sampleFrames } from "../utils/amostra";
import type { ClipPlayer } from "../utils/clipe";
import { releaseCanvas } from "../utils/imagem";
import { extractMainColor, getAverageColor } from "../utils/paleta";

const SAMPLE_ERROR =
  "Não foi possível aplicar o trecho. O anterior foi mantido.";

let controller: AbortController | null = null;

export const cancelResample = () => controller?.abort();

export const resampleVideo = async (
  { id, source, originalColor }: RetrospectivePhoto,
  player: ClipPlayer,
  trim: Trim,
) => {
  const { getState } = useRetrospectivaStore;
  if (!getState().startProcessing("trecho")) return;

  const current = new AbortController();
  const { signal } = current;
  controller = current;
  try {
    const size = Math.max(source.width, source.height);
    const sample = await sampleFrames(player, trim, size, signal);
    if (signal.aborted) {
      sample.frames.forEach(releaseCanvas);
      return;
    }
    getState().replaceSample(id, {
      ...sample,
      trim,
      color: extractMainColor(sample.source) ?? originalColor,
      averageColor: getAverageColor(sample.source),
    });
  } catch {
    if (!signal.aborted) useLacunaStore.getState().setNotice(SAMPLE_ERROR);
  } finally {
    if (controller === current) controller = null;
    getState().finishProcessing("trecho");
  }
};
