import React from "react";
import {
  BarraCMY,
  BotaoInicio,
  Box,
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
  PanelContainer,
  Text,
} from "../../components";
import { GALLERY_MODE, LIVE_MODE } from "../../constants/modos";
import { useExportacao } from "../../hooks/useExportacao";
import { useLacunaStore } from "../../store/useLacunaStore";
import { AcoesDaGaleria } from "./AcoesDaGaleria";

export const ControlAreaDesktop: React.FC = () => {
  const isLive = useLacunaStore((state) => state.screen === "live");
  const startLive = useLacunaStore((state) => state.startLive);
  const { isExporting, handleExport } = useExportacao();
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
        />
        <BarraCMY />
      </Box>

      <Box flexDirection="column" gap="1.5rem" display="flex">
        {isLive ? (
          <Button fullWidth onClick={startLive}>
            <Icone name="refazer" />
            Refazer
          </Button>
        ) : (
          <AcoesDaGaleria />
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

        <Box display="flex" flexDirection="column" gap="8px" margin="8px 0 0 0">
          <Button fullWidth onClick={randomizePositions}>
            <Icone name="embaralhar" />
            Randomizar
          </Button>
          <Button
            variant="primary"
            fullWidth
            onClick={handleExport}
            disabled={isExporting}
            aria-busy={isExporting}
          >
            <Icone name="exportar" />
            {isExporting ? "Exportando..." : "Exportar arte"}
          </Button>
        </Box>
      </Box>
    </PanelContainer>
  );
};
