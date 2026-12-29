import React from "react";
import {
  Aviso,
  ConfirmacaoDaGaleria,
  ConfirmacaoDeSaida,
  ConfirmacaoDoIndice,
  ExportacaoDoClipe,
  ImagemExportada,
} from "../components";
import { Captura } from "./Captura";
import { DesktopView } from "./DesktopView";
import { Indice } from "./Indice";
import { MobileView } from "./MobileView";
import { Retrospectiva } from "./Retrospectiva";
import { TelaInicial } from "./TelaInicial";
import { useCameraAoVivo } from "../hooks/useCameraAoVivo";
import { useMobile } from "../hooks/useMobile";
import { useNavegacao } from "../hooks/useNavegacao";
import { useRascunho } from "../hooks/useRascunho";
import { useSessaoDoClipe } from "../hooks/useSessaoDoClipe";
import { useLacunaStore } from "../store/useLacunaStore";

export const Home: React.FC = () => {
  const isMobile = useMobile();
  const screen = useNavegacao();
  const hasCapture = useLacunaStore((state) => state.liveMode === "captured");
  const isExportingVideo = useLacunaStore(
    (state) => state.processing === "video",
  );
  useCameraAoVivo();
  useSessaoDoClipe(screen);
  useRascunho(screen === "galeria");

  if (screen === "inicio") return <TelaInicial />;
  if (screen === "indice") {
    return (
      <>
        <Indice />
        <Aviso />
        <ImagemExportada />
        <ConfirmacaoDoIndice />
      </>
    );
  }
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
      {isExportingVideo && <ExportacaoDoClipe />}
      {screen === "galeria" && <ConfirmacaoDaGaleria />}
    </>
  );
};
