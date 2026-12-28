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
  ControleTrecho,
  ControlesBloqueaveis,
  FaixaRolavel,
  Icone,
  type Aba,
} from "../../components";
import {
  DEFAULT_TAB,
  selectClip,
  selectIsBusy,
  TRIM_TAB,
  useLacunaStore,
} from "../../store/useLacunaStore";

const Container = styled.aside`
  flex-shrink: 0;
  background-color: ${({ theme }) => theme.colors.background};
  z-index: 20;
`;

const ShapeStrip = styled(FaixaRolavel)`
  background-color: ${({ theme }) => theme.colors.stage};
`;

const Divider = styled.div`
  flex-shrink: 0;
  width: 1px;
  margin: 10px 6px;
  background-color: ${({ theme }) => theme.colors.border};
`;

const TABS: Aba[] = [
  {
    id: DEFAULT_TAB,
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
        <ControleFonte />
        <ControleAlinhamento />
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
        <ShapeStrip>
          <ControleForma isInline />
          <Divider />
          <ControleAcabamento isInline />
        </ShapeStrip>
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

const CLIP_TABS: Aba[] = [
  TABS[0],
  {
    id: TRIM_TAB,
    label: "Trecho",
    icon: "ritmo",
    content: <ControleTrecho />,
  },
  ...TABS.slice(1),
];

export const ControlAreaMobile: React.FC = () => {
  const hasClip = useLacunaStore((state) => selectClip(state) !== null);
  const activeTab = useLacunaStore((state) => state.activeTab);
  const setActiveTab = useLacunaStore((state) => state.setActiveTab);
  const isBusy = useLacunaStore(selectIsBusy);
  const randomizePositions = useLacunaStore(
    (state) => state.randomizePositions,
  );

  return (
    <Container>
      <ControlesBloqueaveis disabled={isBusy} aria-busy={isBusy}>
        <Abas
          label="Ferramentas"
          tabs={hasClip ? CLIP_TABS : TABS}
          activeId={activeTab}
          onSelect={setActiveTab}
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
      </ControlesBloqueaveis>
    </Container>
  );
};
