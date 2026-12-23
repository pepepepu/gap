import React from "react";
import styled from "styled-components";
import {
  Abas,
  Box,
  Button,
  ControleCorFundo,
  ControleCorTexto,
  ControleForma,
  ControleFormato,
  ControleOrdem,
  ControleOrientacao,
  ControleQuantidade,
  ControleSeparador,
  ControleTamanhoRecorte,
  ControleTamanhoTexto,
  ControleTexto,
  Icone,
  type Aba,
} from "../../components";
import { useLacunaStore } from "../../store/useLacunaStore";

const Container = styled.aside`
  flex-shrink: 0;
  background-color: ${({ theme }) => theme.colors.background};
  border-top: 1px solid ${({ theme }) => theme.colors.border};
  z-index: 20;
`;

const TABS: Aba[] = [
  {
    id: "texto",
    label: "Texto",
    icon: "texto",
    content: (
      <>
        <ControleTexto lines={2} />
        <ControleSeparador />
        <ControleTamanhoTexto />
      </>
    ),
  },
  {
    id: "recorte",
    label: "Recorte",
    icon: "recorte",
    content: (
      <>
        <ControleForma />
        <ControleQuantidade />
        <ControleTamanhoRecorte />
      </>
    ),
  },
  {
    id: "cores",
    label: "Cores",
    icon: "cores",
    content: (
      <Box display="flex" gap="1rem">
        <ControleCorFundo />
        <ControleCorTexto />
      </Box>
    ),
  },
  {
    id: "formato",
    label: "Formato",
    icon: "formato",
    content: (
      <>
        <ControleFormato label="Formato da imagem" />
        <Box display="flex" gap="1rem">
          <ControleOrientacao label="Orientação" />
          <ControleOrdem label="Ordem" />
        </Box>
      </>
    ),
  },
];

export const ControlAreaMobile: React.FC = () => {
  const randomizePositions = useLacunaStore(
    (state) => state.randomizePositions,
  );

  return (
    <Container>
      <Abas
        label="Ferramentas"
        tabs={TABS}
        action={
          <Button
            isSquare
            aria-label="Randomizar recortes"
            title="Randomizar recortes"
            onClick={randomizePositions}
          >
            <Icone name="embaralhar" />
          </Button>
        }
      />
    </Container>
  );
};
