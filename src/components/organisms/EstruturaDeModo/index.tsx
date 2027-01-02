import React, { useState } from "react";
import styled from "styled-components";
import type { Mode } from "../../../constants/modos";
import { useMobile } from "../../../hooks/useMobile";
import { BarraCMY, Button, Icone } from "../../atoms";
import {
  Abas,
  BotaoInicio,
  ControlesBloqueaveis,
  PanelContainer,
  RodapeDoPainel,
  type Aba,
} from "../../molecules";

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

interface EstruturaDeModoProps {
  mode: Mode;
  tabs: Aba[];
  selectedTab?: string;
  onSelectTab?: (id: string) => void;
  toolsLabel: string;
  exportLabel: string;
  isBusy: boolean;
  isExporting: boolean;
  isDialogOpen: boolean;
  onExport: () => void;
  inputs: React.ReactNode;
  children: React.ReactNode;
}

export const EstruturaDeModo: React.FC<EstruturaDeModoProps> = ({
  mode,
  tabs,
  selectedTab,
  onSelectTab,
  toolsLabel,
  exportLabel,
  isBusy,
  isExporting,
  isDialogOpen,
  onExport,
  inputs,
  children,
}) => {
  const isMobile = useMobile();
  const [activeTab, setActiveTab] = useState(tabs[0].id);

  return (
    <Container $isMobile={isMobile}>
      {inputs}
      {isMobile ? (
        <Header>
          <BotaoInicio mode={mode} logoWidth="76px" disabled={isExporting} />
          <Button
            variant="primary"
            isSquare
            aria-label={exportLabel}
            title={exportLabel}
            disabled={isBusy}
            style={{ visibility: isDialogOpen ? "hidden" : "visible" }}
            onClick={onExport}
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
              onClick={onExport}
            >
              <Icone name="exportar" size="1.1rem" />
              {exportLabel}
            </Button>
          </RodapeDoPainel>
        </PanelContainer>
      )}

      <Stage>{children}</Stage>

      {isMobile && (
        <Tools>
          <ControlesBloqueaveis disabled={isBusy} aria-busy={isBusy}>
            <Abas
              label={toolsLabel}
              tabs={tabs}
              activeId={selectedTab ?? activeTab}
              onSelect={onSelectTab ?? setActiveTab}
              isDense
            />
          </ControlesBloqueaveis>
        </Tools>
      )}
    </Container>
  );
};
