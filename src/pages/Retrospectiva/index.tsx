import React, { useEffect } from "react";
import styled from "styled-components";
import {
  Abas,
  BarraCMY,
  BotaoInicio,
  ControleEstiloRetrospectiva,
  ControleModelo,
  ControleRitmo,
  ControleTextoRetrospectiva,
  GerenciadorDeFotos,
  PalcoRetrospectiva,
  PanelContainer,
  type Aba,
} from "../../components";
import { RETROSPECTIVE_MODE } from "../../constants/modos";
import { useImportacaoDeFotos } from "../../hooks/useImportacaoDeFotos";
import { useMobile } from "../../hooks/useMobile";
import { useRetrospectivaStore } from "../../store/useRetrospectivaStore";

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

  useEffect(() => () => useRetrospectivaStore.getState().clearPhotos(), []);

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
      content: <ControleEstiloRetrospectiva />,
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
        accept="image/*"
        multiple
        aria-label="Adicionar fotos"
        style={{ display: "none" }}
        onChange={handleFiles}
      />

      {isMobile ? (
        <Header>
          <BotaoInicio mode={RETROSPECTIVE_MODE} logoWidth="76px" />
        </Header>
      ) : (
        <PanelContainer>
          <PanelHeader>
            <BotaoInicio mode={RETROSPECTIVE_MODE} logoWidth="84px" />
            <BarraCMY />
          </PanelHeader>
          <Sections>
            {tabs.map(({ id, content }) => (
              <React.Fragment key={id}>{content}</React.Fragment>
            ))}
          </Sections>
        </PanelContainer>
      )}

      <Stage>
        <PalcoRetrospectiva />
      </Stage>

      {isMobile && (
        <Tools>
          <Abas label="Ferramentas da retrospectiva" tabs={tabs} isDense />
        </Tools>
      )}
    </Container>
  );
};
