import React, { useCallback, useEffect, useState } from "react";
import styled from "styled-components";
import {
  Abas,
  BarraCMY,
  BotaoInicio,
  Button,
  ControleEstiloRetrospectiva,
  ControleModelo,
  ControleRitmo,
  ControleTextoRetrospectiva,
  ControlesBloqueaveis,
  ExportacaoDaRetrospectiva,
  GerenciadorDeFotos,
  Icone,
  PalcoRetrospectiva,
  PanelContainer,
  Processamento,
  RodapeDoPainel,
  type Aba,
} from "../../components";
import { getRetrospectiveMode } from "../../constants/modos";
import { cancelResample } from "../../hooks/reamostragem";
import { useImagemDeFundo } from "../../hooks/useImagemDeFundo";
import { useImportacaoDeFotos } from "../../hooks/useImportacaoDeFotos";
import { useMobile } from "../../hooks/useMobile";
import { useTelaAcesa } from "../../hooks/useTelaAcesa";
import { useTemporada } from "../../hooks/useTemporada";
import { releasePageGrain } from "../../render/retrospectiva/graoDaPagina";
import { useLacunaStore } from "../../store/useLacunaStore";
import { useRetrospectivaStore } from "../../store/useRetrospectivaStore";
import {
  canRecordCanvas,
  UNSUPPORTED_VIDEO_NOTICE,
} from "../../utils/gravacao";

const Container = styled.div<{ $isMobile: boolean }>`
  display: flex;
  flex-direction: ${({ $isMobile }) => ($isMobile ? "column" : "row")};
  align-items: ${({ $isMobile }) => ($isMobile ? "stretch" : "center")};
  width: 100%;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  background-color: ${({ theme, $isMobile }) =>
    $isMobile ? theme.colors.background : theme.colors.stage};
`;

const Header = styled.header`
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: calc(8px + env(safe-area-inset-top))
    max(1rem, env(safe-area-inset-right)) 8px
    max(1rem, env(safe-area-inset-left));
`;

const PanelHeader = styled.header`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 2rem;
`;

const Sections = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
`;

const Stage = styled.main`
  position: relative;
  flex: 1;
  align-self: stretch;
  min-width: 0;
  min-height: 0;
  background-color: ${({ theme }) => theme.colors.stage};
  container-type: size;
`;

const Tools = styled.aside`
  flex-shrink: 0;
`;

export const Retrospectiva: React.FC = () => {
  const season = useTemporada();
  const mode = getRetrospectiveMode(season);
  const isMobile = useMobile();
  const [activeTab, setActiveTab] = useState("modelo");
  const { inputRef, handleFiles, progress, openFilePicker, cancelImport } =
    useImportacaoDeFotos();
  const {
    inputRef: backgroundInputRef,
    handleFile: handleBackgroundFile,
    cancelLoad,
    ...backgroundLoader
  } = useImagemDeFundo();
  const processing = useRetrospectivaStore((state) => state.processing);
  const isBusy = processing !== null;
  const isExporting = processing === "video";
  useTelaAcesa(processing === "importacao");
  const closeExport = useCallback(
    () => useRetrospectivaStore.getState().finishProcessing("video"),
    [],
  );

  useEffect(
    () => () => {
      useRetrospectivaStore.getState().reset();
      releasePageGrain();
    },
    [],
  );

  const handleExport = () => {
    const { setNotice } = useLacunaStore.getState();
    if (canRecordCanvas()) {
      if (useRetrospectivaStore.getState().startProcessing("video")) {
        setNotice(null);
      }
      return;
    }
    setNotice(UNSUPPORTED_VIDEO_NOTICE);
  };

  const tabs: Aba[] = [
    {
      id: "modelo",
      label: "Modelo",
      icon: "modelo",
      content: <ControleModelo />,
    },
    {
      id: "midia",
      label: "Mídia",
      icon: "fotos",
      content: <GerenciadorDeFotos openFilePicker={openFilePicker} />,
    },
    {
      id: "texto",
      label: "Texto",
      icon: "texto",
      content: <ControleTextoRetrospectiva />,
    },
    {
      id: "estilo",
      label: "Estilo",
      icon: "estilo",
      content: (
        <ControleEstiloRetrospectiva backgroundLoader={backgroundLoader} />
      ),
    },
    {
      id: "ritmo",
      label: "Ritmo",
      icon: "ritmo",
      content: <ControleRitmo />,
    },
  ];

  return (
    <Container $isMobile={isMobile}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*,video/*"
        multiple
        aria-label="Adicionar fotos e vídeos"
        disabled={isBusy}
        style={{ display: "none" }}
        onChange={handleFiles}
      />
      <input
        ref={backgroundInputRef}
        type="file"
        accept="image/*"
        aria-label="Imagem de fundo"
        disabled={isBusy}
        style={{ display: "none" }}
        onChange={handleBackgroundFile}
      />

      {isMobile ? (
        <Header>
          <BotaoInicio mode={mode} logoWidth="76px" disabled={isExporting} />
          <Button
            variant="primary"
            isSquare
            aria-label="Exportar vídeo"
            title="Exportar vídeo"
            disabled={isBusy}
            onClick={handleExport}
          >
            <Icone name="exportar" />
          </Button>
        </Header>
      ) : (
        <PanelContainer>
          <PanelHeader>
            <BotaoInicio mode={mode} logoWidth="84px" disabled={isExporting} />
            <BarraCMY />
          </PanelHeader>
          <ControlesBloqueaveis disabled={isBusy} aria-busy={isBusy}>
            <Sections>
              {tabs.map(({ id, content }) => (
                <React.Fragment key={id}>{content}</React.Fragment>
              ))}
            </Sections>
          </ControlesBloqueaveis>
          <RodapeDoPainel>
            <Button
              variant="primary"
              fullWidth
              disabled={isBusy}
              aria-busy={isExporting}
              onClick={handleExport}
            >
              <Icone name="exportar" size="1.1rem" />
              Exportar vídeo
            </Button>
          </RodapeDoPainel>
        </PanelContainer>
      )}

      <Stage>
        <PalcoRetrospectiva isSuspended={isBusy} />
        {processing === "importacao" && (
          <Processamento
            label="Preparando mídia"
            detail={
              progress
                ? `${progress.isVideo ? "Vídeo" : "Foto"} · ${progress.current} de ${progress.total}`
                : undefined
            }
            onCancel={cancelImport}
          />
        )}
        {processing === "trecho" && (
          <Processamento label="Aplicando trecho" onCancel={cancelResample} />
        )}
        {processing === "fundo" && (
          <Processamento label="Preparando imagem" onCancel={cancelLoad} />
        )}
      </Stage>

      {isMobile && (
        <Tools>
          <ControlesBloqueaveis disabled={isBusy} aria-busy={isBusy}>
            <Abas
              label={season.toolsLabel}
              tabs={tabs}
              activeId={activeTab}
              onSelect={setActiveTab}
              isDense
            />
          </ControlesBloqueaveis>
        </Tools>
      )}
      {isExporting && <ExportacaoDaRetrospectiva onClose={closeExport} />}
    </Container>
  );
};
