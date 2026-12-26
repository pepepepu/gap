import React from "react";
import styled from "styled-components";
import {
  BotaoInicio,
  BotaoLive,
  Button,
  Carregando,
  ControlesLive,
  Icone,
} from "../../components";
import { useExportacao } from "../../hooks/useExportacao";
import { useUploadDeImagem } from "../../hooks/useUploadDeImagem";
import { ControlAreaMobile } from "./ControlAreaMobile";
import { PreviewAreaMobile } from "./PreviewAreaMobile";

const Container = styled.div`
  display: flex;
  flex-direction: column;
  height: 100dvh;
  width: 100%;
  overflow: hidden;
  background-color: ${({ theme }) => theme.colors.background};
`;

const Header = styled.header`
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: calc(8px + env(safe-area-inset-top))
    max(1rem, env(safe-area-inset-right)) 8px
    max(1rem, env(safe-area-inset-left));
  z-index: 10;
`;

const Actions = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
`;

const FileName = styled.span`
  display: none;

  @media (min-width: 500px) {
    display: block;
    max-width: 14ch;
    overflow: hidden;
    text-overflow: ellipsis;
    line-height: 1.4;
  }
`;

const HeaderButton = styled(Button)`
  padding: 0 12px;
`;

const UploadButton = styled(HeaderButton)`
  && {
    background-color: ${({ theme }) => theme.colors.stage};
    border-color: transparent;
  }
`;

export const MobileView: React.FC = () => {
  const {
    hasImage,
    imageName,
    fileInputRef,
    openFilePicker,
    handleImageUpload,
    handleRemoveImage,
  } = useUploadDeImagem();
  const { isExporting, handleExport } = useExportacao();

  return (
    <Container>
      <Header>
        <BotaoInicio logoWidth="76px" />

        <input
          type="file"
          accept="image/*"
          aria-label="Enviar imagem"
          ref={fileInputRef}
          style={{ display: "none" }}
          onChange={handleImageUpload}
        />

        <Actions>
          {hasImage ? (
            <>
              <HeaderButton
                isQuietOnMobile
                aria-label={`Trocar imagem: ${imageName}`}
                title="Trocar imagem"
                onClick={openFilePicker}
              >
                <Icone name="imagem" />
                <FileName>{imageName}</FileName>
              </HeaderButton>
              <Button
                isSquare
                isQuietOnMobile
                aria-label="Remover imagem"
                title="Remover imagem"
                onClick={handleRemoveImage}
              >
                <Icone name="remover" />
              </Button>
            </>
          ) : (
            <UploadButton aria-label="Enviar imagem" onClick={openFilePicker}>
              <Icone name="enviar" />
              Enviar
            </UploadButton>
          )}
          <BotaoLive isCompact />
          <Button
            variant="primary"
            isSquare
            aria-label="Exportar"
            title="Exportar"
            onClick={handleExport}
            disabled={isExporting}
            aria-busy={isExporting}
          >
            {isExporting ? <Carregando /> : <Icone name="exportar" />}
          </Button>
        </Actions>
      </Header>

      <PreviewAreaMobile />
      <ControlesLive />

      <ControlAreaMobile />
    </Container>
  );
};
