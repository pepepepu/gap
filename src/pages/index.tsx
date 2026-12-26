import React from "react";
import { Aviso, ImagemExportada } from "../components";
import { DesktopView } from "./DesktopView";
import { MobileView } from "./MobileView";
import { Retrospectiva } from "./Retrospectiva";
import { TelaInicial } from "./TelaInicial";
import { useCameraAoVivo } from "../hooks/useCameraAoVivo";
import { useMobile } from "../hooks/useMobile";
import { useNavegacao } from "../hooks/useNavegacao";

export const Home: React.FC = () => {
  const isMobile = useMobile();
  const screen = useNavegacao();
  useCameraAoVivo();

  if (screen === "inicio") return <TelaInicial />;
  if (screen === "retrospectiva") return <Retrospectiva />;

  return (
    <>
      {isMobile ? <MobileView /> : <DesktopView />}
      <Aviso />
      <ImagemExportada />
    </>
  );
};
