import React from "react";
import styled from "styled-components";
import { BotaoInicio, Button, Carregando, Icone } from "../../components";
import { GALLERY_MODE, LIVE_MODE } from "../../constants/modos";
import { useExportacao } from "../../hooks/useExportacao";
import { selectIsBusy, useLacunaStore } from "../../store/useLacunaStore";
import { AcoesDaGaleria } from "./AcoesDaGaleria";
import { ControlAreaMobile } from "./ControlAreaMobile";
import { PreviewAreaMobile } from "./PreviewAreaMobile";

const Container = styled.div`
  display: flex;
  flex-direction: column;
  height: 100dvh;
  width: 100%;
  overflow: hidden;
  background-color: ${({ theme }) => theme.colors.background};
`;

const Header = styled.header`
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: calc(8px + env(safe-area-inset-top))
    max(1rem, env(safe-area-inset-right)) 8px
    max(1rem, env(safe-area-inset-left));
  z-index: 10;
`;

const Actions = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
`;

const RetakeButton = styled(Button)`
  && {
    padding: 0 12px;
    background-color: ${({ theme }) => theme.colors.stage};
    border-color: transparent;
  }
`;

export const MobileView: React.FC = () => {
  const isLive = useLacunaStore((state) => state.screen === "live");
  const isBusy = useLacunaStore(selectIsBusy);
  const isDialogOpen = useLacunaStore((state) => state.processing === "video");
  const startLive = useLacunaStore((state) => state.startLive);
  const { isExporting, canExport, handleExport } = useExportacao();

  return (
    <Container>
      <Header>
        <BotaoInicio
          mode={isLive ? LIVE_MODE : GALLERY_MODE}
          logoWidth="76px"
          disabled={isBusy}
        />

        <Actions>
          {isLive ? (
            <RetakeButton disabled={isBusy} onClick={startLive}>
              <Icone name="refazer" />
              Refazer
            </RetakeButton>
          ) : (
            <AcoesDaGaleria />
          )}
          <Button
            variant="primary"
            isSquare
            aria-label={
              canExport
                ? "Exportar"
                : "Exportar: envie uma foto ou um vídeo primeiro"
            }
            title={
              canExport
                ? "Exportar"
                : "Envie uma foto ou um vídeo para exportar"
            }
            onClick={handleExport}
            disabled={isExporting || !canExport}
            aria-busy={isExporting}
            style={{ visibility: isDialogOpen ? "hidden" : "visible" }}
          >
            {isExporting ? <Carregando /> : <Icone name="exportar" />}
          </Button>
        </Actions>
      </Header>

      <PreviewAreaMobile />

      <ControlAreaMobile />
    </Container>
  );
};
