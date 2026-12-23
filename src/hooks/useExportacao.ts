import { useLacunaStore } from "../store/useLacunaStore";
import { captureArt, downloadImage, isIOS } from "../utils/exportacao";

const EXPORT_ELEMENT_ID = "export-canvas";
const EXPORT_FILE_NAME = "lacuna-arte.png";

export const useExportacao = () => {
  const isExporting = useLacunaStore((state) => state.isExporting);
  const setIsExporting = useLacunaStore((state) => state.setIsExporting);
  const setExportedArt = useLacunaStore((state) => state.setExportedArt);
  const setNotice = useLacunaStore((state) => state.setNotice);

  const handleExport = async () => {
    if (useLacunaStore.getState().isExporting) return;

    setNotice(null);
    setIsExporting(true);

    try {
      const art = await captureArt(EXPORT_ELEMENT_ID);
      if (isIOS()) {
        setExportedArt(art);
      } else {
        downloadImage(art, EXPORT_FILE_NAME);
      }
    } catch {
      setNotice("Não foi possível exportar a arte. Tente novamente.");
    } finally {
      setIsExporting(false);
    }
  };

  return { isExporting, handleExport };
};
