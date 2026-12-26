import React, { useCallback, useEffect, useState } from "react";
import styled from "styled-components";
import {
  Abas,
  BotaoInicio,
  Button,
  ControleEstiloRetrospectiva,
  ControleModelo,
  ControleRitmo,
  ControleTextoRetrospectiva,
  ExportacaoDeVideo,
  GerenciadorDeFotos,
  Icone,
  PalcoRetrospectiva,
  PanelContainer,
  type Aba,
} from "../../components";
import { RETROSPECTIVE_MODE } from "../../constants/modos";
import { useImagemDeFundo } from "../../hooks/useImagemDeFundo";
import { useImportacaoDeFotos } from "../../hooks/useImportacaoDeFotos";
import { useMobile } from "../../hooks/useMobile";
import { useLacunaStore } from "../../store/useLacunaStore";
import { useRetrospectivaStore } from "../../store/useRetrospectivaStore";
import { canRecordCanvas } from "../../utils/gravacao";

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
`;

const Tools = styled.aside`
  flex-shrink: 0;
`;

export const Retrospectiva: React.FC = () => {
  const isMobile = useMobile();
  const { inputRef, handleFiles, ...importer } = useImportacaoDeFotos();

  const {
    inputRef: backgroundInputRef,
    handleFile: handleBackgroundFile,
    ...backgroundLoader
  } = useImagemDeFundo();
  const [isExporting, setIsExporting] = useState(false);
  const closeExport = useCallback(() => setIsExporting(false), []);

  useEffect(
    () => () => {
      const { clearPhotos, setBackground } = useRetrospectivaStore.getState();
      clearPhotos();
      setBackground(null);
    },
    [],
  );

  const handleExport = () => {
    const { setNotice } = useLacunaStore.getState();
    if (canRecordCanvas()) {
      setNotice(null);
      setIsExporting(true);
      return;
    }
    setNotice(
      "Este navegador não grava vídeo. Atualize-o ou abra o gap[] no Safari ou no Chrome.",
    );
  };

  const tabs: Aba[] = [
    {
      id: "modelo",
      label: "Modelo",
      icon: "modelo",
      content: <ControleModelo />,
    },
    {
      id: "fotos",
      label: "Fotos",
      icon: "fotos",
      content: <GerenciadorDeFotos importer={importer} />,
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

  const isBusy =
    isExporting || importer.progress !== null || backgroundLoader.isLoading;

  return (
    <Container $isMobile={isMobile}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        aria-label="Adicionar fotos"
        style={{ display: "none" }}
        onChange={handleFiles}
      />
      <input
        ref={backgroundInputRef}
        type="file"
        accept="image/*"
        aria-label="Imagem de fundo"
        style={{ display: "none" }}
        onChange={handleBackgroundFile}
      />

      {isMobile ? (
        <Header>
          <BotaoInicio mode={RETROSPECTIVE_MODE} logoWidth="76px" />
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
            <BotaoInicio mode={RETROSPECTIVE_MODE} logoWidth="84px" />
            <Button
              variant="primary"
              aria-label="Exportar vídeo"
              disabled={isBusy}
              onClick={handleExport}
            >
              <Icone name="exportar" size="1.1rem" />
              Exportar
            </Button>
          </PanelHeader>
          <Sections>
            {tabs.map(({ id, content }) => (
              <React.Fragment key={id}>{content}</React.Fragment>
            ))}
          </Sections>
        </PanelContainer>
      )}

      <Stage>
        <PalcoRetrospectiva isSuspended={isExporting} />
      </Stage>

      {isMobile && (
        <Tools>
          <Abas label="Ferramentas da retrospectiva" tabs={tabs} isDense />
        </Tools>
      )}
      {isExporting && <ExportacaoDeVideo onClose={closeExport} />}
    </Container>
  );
};
