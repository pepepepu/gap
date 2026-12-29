import { INDEX_FILE_NAME } from "../constants/indice";
import { renderIndex } from "../render/indice/exportacao";
import { selectIndexScene, useIndiceStore } from "../store/useIndiceStore";
import { useLacunaStore } from "../store/useLacunaStore";
import {
  canShareFile,
  downloadFile,
  isIOS,
  shareFile,
} from "../utils/exportacao";

const waitForPaint = () =>
  new Promise<void>((resolve) => {
    const timeout = setTimeout(resolve, 100);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        clearTimeout(timeout);
        resolve();
      }),
    );
  });

const saveFile = (file: File) => {
  if (isIOS()) {
    const { screen, setExportedArt } = useLacunaStore.getState();
    if (screen === "indice") setExportedArt(URL.createObjectURL(file));
  } else {
    downloadFile(file, file.name);
  }
};

export const exportIndex = async () => {
  const { getState } = useIndiceStore;
  if (!getState().startProcessing("exportacao")) return;

  const { setNotice } = useLacunaStore.getState();
  let file: File | null = null;
  setNotice(null);
  try {
    await waitForPaint();
    const art = await renderIndex(selectIndexScene(getState()));
    file = new File([art], INDEX_FILE_NAME, { type: art.type });
  } catch {
    setNotice("Não foi possível exportar a arte. Tente novamente.");
  } finally {
    getState().finishProcessing("exportacao");
  }

  if (!file) return;
  const image = file;
  if (canShareFile(image)) await shareFile(image, () => saveFile(image));
  else saveFile(image);
};
