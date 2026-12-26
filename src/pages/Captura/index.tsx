import React from "react";
import styled from "styled-components";
import {
  BarraDeCaptura,
  BotaoInicio,
  CanvasArte,
  ControleFormato,
} from "../../components";
import { LIVE_MODE } from "../../constants/modos";

const Container = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  background-color: ${({ theme }) => theme.colors.background};
`;

const Header = styled.header`
  flex-shrink: 0;
  display: flex;
  padding: calc(8px + env(safe-area-inset-top))
    max(1rem, env(safe-area-inset-right)) 8px
    max(1rem, env(safe-area-inset-left));
`;

const Stage = styled.main`
  flex: 1;
  min-height: 0;
  position: relative;
  background-color: ${({ theme }) => theme.colors.stage};
`;

const FormatRow = styled.div`
  flex-shrink: 0;
  width: 100%;
  max-width: calc(384px + 2rem);
  margin: 0 auto;
  padding: 12px max(1rem, env(safe-area-inset-right)) 0
    max(1rem, env(safe-area-inset-left));
`;

export const Captura: React.FC = () => (
  <Container>
    <Header>
      <BotaoInicio mode={LIVE_MODE} logoWidth="76px" />
    </Header>
    <Stage>
      <CanvasArte margin="16px" />
    </Stage>
    <FormatRow>
      <ControleFormato label="Formato" hideTitleOnMobile />
    </FormatRow>
    <BarraDeCaptura />
  </Container>
);
