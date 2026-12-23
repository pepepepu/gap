import React from "react";
import {
  PiBoxArrowUpFill,
  PiExportFill,
  PiImageFill,
  PiPuzzlePieceFill,
  PiTrashFill,
} from "react-icons/pi";
import logo from "../../assets/images/logomark02.png";
import {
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
  Image,
  PanelContainer,
  Text,
} from "../../components";
import { useExportacao } from "../../hooks/useExportacao";
import { useUploadDeImagem } from "../../hooks/useUploadDeImagem";
import { useLacunaStore } from "../../store/useLacunaStore";
import { theme } from "../../styles/theme";

export const ControlAreaDesktop: React.FC = () => {
  const {
    previewImage,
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
      <Box display="flex" justifyContent="center" margin="0 0 2rem 0">
        <Image src={logo} width="70px" alt="gap-logo" objectFit="contain" />
      </Box>

      <Box flexDirection="column" gap="1.5rem" display="flex">
        <input
          type="file"
          accept="image/*"
          ref={fileInputRef}
          style={{ display: "none" }}
          onChange={handleImageUpload}
        />

        {previewImage ? (
          <Box display="flex" gap="10px" alignItems="center">
            <Button
              onClick={openFilePicker}
              style={{
                backgroundColor: theme.colors.green,
                color: theme.colors.black,
                border: `1px solid ${theme.colors.green}`,
                borderRadius: "0px",
                display: "flex",
                flexDirection: "row",
                justifyContent: "center",
                alignItems: "center",
                gap: "10px",
                flex: 1,
                overflow: "hidden",
              }}
            >
              <PiImageFill size={"1.2rem"} style={{ flexShrink: 0 }} />
              <Text
                style={{
                  textAlign: "center",
                  fontWeight: 500,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  maxWidth: "180px",
                  letterSpacing: "-0.7PX",
                }}
              >
                {imageName || "Imagem Selecionada"}
              </Text>
            </Button>
            <Button
              onClick={handleRemoveImage}
              style={{
                backgroundColor: theme.colors.red,
                color: theme.colors.white,
                border: "none",
                borderRadius: "0px",
                width: "44px",
                height: "44px",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                padding: 0,
                flexShrink: 0,
              }}
            >
              <PiTrashFill size={"1.2rem"} />
            </Button>
          </Box>
        ) : (
          <Button
            onClick={openFilePicker}
            style={{
              backgroundColor: theme.colors.green,
              color: theme.colors.black,
              border: `2px solid ${theme.colors.green}`,
              borderRadius: "0px",
              display: "flex",
              flexDirection: "row",
              justifyContent: "center",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <PiBoxArrowUpFill size={"1.2rem"} />
            <Text style={{ textAlign: "center", fontWeight: 700 }}>
              Enviar Imagem
            </Text>
          </Button>
        )}

        <ControleTexto lines={5} />

        <Box display="flex" gap="1rem">
          <ControleCorFundo />
          <ControleCorTexto />
        </Box>

        <ControleFormato label="Formato da imagem" />
        <ControleOrientacao label="Orientação dos blocos" />
        <ControleOrdem label="Ordem de exibição" />
        <ControleSeparador />
        <ControleTamanhoTexto />
        <ControleForma />
        <ControleQuantidade />
        <ControleTamanhoRecorte />

        <Box
          width={"100%"}
          display={"flex"}
          flexDirection={"column"}
          gap={"10px"}
          margin={"20px 0 0 0"}
        >
          <Button
            style={{
              backgroundColor: theme.colors.green,
              color: theme.colors.black,
              border: `1px solid ${theme.colors.green}`,
              borderRadius: "0px",
              display: "flex",
              flexDirection: "row",
              justifyContent: "center",
              alignItems: "center",
              gap: "10px",
              flex: 1,
              overflow: "hidden",
            }}
            onClick={randomizePositions}
          >
            <PiPuzzlePieceFill size={"1.2rem"} style={{ flexShrink: 0 }} />
            <Text
              style={{
                textAlign: "center",
                fontWeight: 500,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                maxWidth: "180px",
              }}
            >
              Randomizar
            </Text>
          </Button>
          <Button
            style={{
              backgroundColor: theme.colors.green,
              color: theme.colors.black,
              border: `1px solid ${theme.colors.green}`,
              borderRadius: "0px",
              display: "flex",
              flexDirection: "row",
              justifyContent: "center",
              alignItems: "center",
              gap: "10px",
              flex: 1,
              overflow: "hidden",
            }}
            fullWidth
            onClick={handleExport}
            disabled={isExporting}
            aria-busy={isExporting}
          >
            <PiExportFill size={"1.2rem"} style={{ flexShrink: 0 }} />
            <Text
              style={{
                textAlign: "center",
                fontWeight: 500,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                maxWidth: "180px",
              }}
            >
              {isExporting ? "Exportando..." : "Exportar arte"}
            </Text>
          </Button>
        </Box>
      </Box>
    </PanelContainer>
  );
};
