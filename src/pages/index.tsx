import React from "react";
import {
  Aviso,
  ConfirmacaoDaGaleria,
  ConfirmacaoDeSaida,
  ImagemExportada,
} from "../components";
import { Captura } from "./Captura";
import { DesktopView } from "./DesktopView";
import { MobileView } from "./MobileView";
import { Retrospectiva } from "./Retrospectiva";
import { TelaInicial } from "./TelaInicial";
import { useCameraAoVivo } from "../hooks/useCameraAoVivo";
import { useMobile } from "../hooks/useMobile";
import { useNavegacao } from "../hooks/useNavegacao";
import { useRascunho } from "../hooks/useRascunho";
import { useLacunaStore } from "../store/useLacunaStore";

export const Home: React.FC = () => {
  const isMobile = useMobile();
  const screen = useNavegacao();
  const hasCapture = useLacunaStore((state) => state.liveMode === "captured");
  useCameraAoVivo();
  useRascunho(screen === "galeria");

  if (screen === "inicio") return <TelaInicial />;
  if (screen === "retrospectiva") {
    return (
      <>
        <Retrospectiva />
        <Aviso />
        <ConfirmacaoDeSaida />
      </>
    );
  }

  const isCapturing = screen === "live" && !hasCapture;
  const Editor = isMobile ? MobileView : DesktopView;

  return (
    <>
      {isCapturing ? <Captura /> : <Editor />}
      <Aviso />
      <ImagemExportada />
      {screen === "galeria" && <ConfirmacaoDaGaleria />}
    </>
  );
};
