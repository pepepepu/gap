import React from "react";
import {
  BarraCMY,
  BotaoInicio,
  Box,
  Button,
  Carregando,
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
  Icone,
  PanelContainer,
  RodapeDoPainel,
  Text,
} from "../../components";
import { GALLERY_MODE, LIVE_MODE } from "../../constants/modos";
import { useExportacao } from "../../hooks/useExportacao";
import {
  selectClip,
  selectIsBusy,
  useLacunaStore,
} from "../../store/useLacunaStore";
import { AcoesDaGaleria } from "./AcoesDaGaleria";

export const ControlAreaDesktop: React.FC = () => {
  const isLive = useLacunaStore((state) => state.screen === "live");
  const isBusy = useLacunaStore(selectIsBusy);
  const hasClip = useLacunaStore((state) => selectClip(state) !== null);
  const startLive = useLacunaStore((state) => state.startLive);
  const { isExporting, canExport, handleExport } = useExportacao();
  const randomizePositions = useLacunaStore(
    (state) => state.randomizePositions,
  );

  return (
    <PanelContainer>
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems="center"
        margin="0 0 2rem 0"
      >
        <BotaoInicio
          mode={isLive ? LIVE_MODE : GALLERY_MODE}
          logoWidth="84px"
          disabled={isBusy}
        />
        <BarraCMY />
      </Box>

      <ControlesBloqueaveis disabled={isBusy} aria-busy={isBusy}>
        <Box flexDirection="column" gap="1.5rem" display="flex">
          {isLive ? (
            <Button fullWidth onClick={startLive}>
              <Icone name="refazer" />
              Refazer
            </Button>
          ) : (
            <AcoesDaGaleria />
          )}

          {hasClip && (
            <Box display="flex" flexDirection="column" gap="10px">
              <Text size="0.85rem" weight="600">
                Trecho
              </Text>
              <ControleTrecho />
            </Box>
          )}

          <Box display="flex" flexDirection="column" gap="10px">
            <Text size="0.85rem" weight="600">
              Estilo
            </Text>
            <ControleEstilo />
          </Box>

          <ControleTexto lines={5} />
          <ControleFonte />
          <ControleAlinhamento />

          <Box display="flex" flexDirection="column" gap="10px">
            <Text size="0.85rem" weight="600">
              Cores
            </Text>
            <ControleCores />
          </Box>

          <ControleFormato label="Formato da imagem" />
          <ControleOrientacao label="Orientação dos blocos" />
          <ControleOrdem label="Ordem de exibição" />
          <ControleSeparador />
          <ControleTamanhoTexto />
          <ControleForma />
          <ControleAcabamento />
          <ControleQuantidade />
          <ControleTamanhoRecorte />
          <ControleImpressao />
          <ControleGrao />

          <Button fullWidth onClick={randomizePositions}>
            <Icone name="embaralhar" />
            Randomizar
          </Button>
        </Box>
      </ControlesBloqueaveis>

      <RodapeDoPainel>
        <Button
          variant="primary"
          fullWidth
          title={
            canExport ? undefined : "Envie uma foto ou um vídeo para exportar"
          }
          onClick={handleExport}
          disabled={isExporting || !canExport}
          aria-busy={isExporting}
        >
          {isExporting ? <Carregando /> : <Icone name="exportar" />}
          {isExporting
            ? "Exportando"
            : hasClip
              ? "Exportar vídeo"
              : "Exportar arte"}
        </Button>
      </RodapeDoPainel>
    </PanelContainer>
  );
};
