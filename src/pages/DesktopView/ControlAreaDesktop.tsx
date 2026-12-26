import React from "react";
import {
  BarraCMY,
  BotaoInicio,
  BotaoLive,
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
  ControlesLive,
  Icone,
  PanelContainer,
  Text,
} from "../../components";
import { useExportacao } from "../../hooks/useExportacao";
import { useUploadDeImagem } from "../../hooks/useUploadDeImagem";
import { useLacunaStore } from "../../store/useLacunaStore";

export const ControlAreaDesktop: React.FC = () => {
  const {
    hasImage,
    imageName,
    fileInputRef,
    openFilePicker,
    handleImageUpload,
    handleRemoveImage,
  } = useUploadDeImagem();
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
        <BotaoInicio logoWidth="84px" />
        <BarraCMY />
      </Box>

      <Box flexDirection="column" gap="1.5rem" display="flex">
        <input
          type="file"
          accept="image/*"
          aria-label="Enviar imagem"
          ref={fileInputRef}
          style={{ display: "none" }}
          onChange={handleImageUpload}
        />

        {hasImage ? (
          <Box display="flex" gap="8px" alignItems="center">
            <Button
              onClick={openFilePicker}
              title="Trocar imagem"
              style={{ flex: 1 }}
            >
              <Icone name="imagem" />
              <Text
                as="span"
                size="0.85rem"
                style={{
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  lineHeight: 1.4,
                }}
              >
                {imageName || "Imagem selecionada"}
              </Text>
            </Button>
            <Button
              isSquare
              aria-label="Remover imagem"
              onClick={handleRemoveImage}
            >
              <Icone name="remover" />
            </Button>
            <BotaoLive isCompact />
          </Box>
        ) : (
          <Box display="flex" gap="8px" alignItems="center">
            <Button onClick={openFilePicker} style={{ flex: 1 }}>
              <Icone name="enviar" />
              Enviar imagem
            </Button>
            <BotaoLive />
          </Box>
        )}
        <ControlesLive />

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
