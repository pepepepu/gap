import React from "react";
import styled from "styled-components";
import {
  Abas,
  Button,
  ControleCores,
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
    content: <ControleCores />,
  },
  {
    id: "formato",
    label: "Formato",
    icon: "formato",
    content: (
      <>
        <ControleFormato label="Formato" />
        <ControleOrientacao label="Orientação" />
        <ControleOrdem label="Ordem" />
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
            isQuietOnMobile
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
