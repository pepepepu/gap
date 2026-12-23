import React from "react";
import styled from "styled-components";
import {
  Abas,
  Button,
  ControleAcabamento,
  ControleAlinhamento,
  ControleCores,
  ControleEstilo,
  ControleFonte,
  ControleForma,
  ControleFormato,
  ControleGrao,
  ControleImpressao,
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

const FontRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 120px;
  gap: 8px;
`;

const ShapeRow = styled.div`
  display: grid;
  grid-template-columns: 4fr 3fr;
  gap: 8px;
`;

const TABS: Aba[] = [
  {
    id: "estilo",
    label: "Estilo",
    icon: "estilo",
    content: <ControleEstilo />,
  },
  {
    id: "texto",
    label: "Texto",
    icon: "texto",
    content: (
      <>
        <ControleTexto lines={2} />
        <FontRow>
          <ControleFonte />
          <ControleAlinhamento />
        </FontRow>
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
        <ShapeRow>
          <ControleForma />
          <ControleAcabamento />
        </ShapeRow>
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
  {
    id: "efeitos",
    label: "Efeitos",
    icon: "efeitos",
    content: (
      <>
        <ControleImpressao />
        <ControleGrao />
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
