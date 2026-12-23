import React from "react";
import { ArteExportacao, Aviso, ImagemExportada } from "../components";
import { DesktopView } from "./DesktopView";
import { MobileView } from "./MobileView";
import { useMobile } from "../hooks/useMobile";
import { useLacunaStore } from "../store/useLacunaStore";

export const Home: React.FC = () => {
  const isMobile = useMobile();
  const isExporting = useLacunaStore((state) => state.isExporting);

  return (
    <>
      {isMobile ? <MobileView /> : <DesktopView />}
      {isExporting && <ArteExportacao />}
      <Aviso />
      <ImagemExportada />
    </>
  );
};
