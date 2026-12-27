import { renderArt } from "../render/exportacao";
import {
  selectCanExport,
  selectComposition,
  useLacunaStore,
} from "../store/useLacunaStore";
import { copyFrame } from "../utils/imagem";
import { downloadFile, isIOS } from "../utils/exportacao";

const EXPORT_FILE_NAME = "lacuna-arte.png";

export const useExportacao = () => {
  const isExporting = useLacunaStore((state) => state.isExporting);
  const canExport = useLacunaStore(selectCanExport);
  const setIsExporting = useLacunaStore((state) => state.setIsExporting);
  const setExportedArt = useLacunaStore((state) => state.setExportedArt);
  const setNotice = useLacunaStore((state) => state.setNotice);

  const handleExport = async () => {
    const state = useLacunaStore.getState();
    const photo =
      state.screen === "live"
        ? state.liveSource && copyFrame(state.liveSource)
        : state.imageFile;
    if (state.isExporting || !selectCanExport(state) || !photo) return;

    setNotice(null);
    setIsExporting(true);

    try {
      const art = await renderArt(selectComposition(state), photo);
      if (isIOS()) {
        setExportedArt(URL.createObjectURL(art));
      } else {
        downloadFile(art, EXPORT_FILE_NAME);
      }
    } catch {
      setNotice("Não foi possível exportar a arte. Tente novamente.");
    } finally {
      setIsExporting(false);
    }
  };

  return { isExporting, canExport, handleExport };
};
