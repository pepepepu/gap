import React from "react";
import styled from "styled-components";
import { Box, Button, Icone, Logo, Text } from "../../components";
import { useUploadDeImagem } from "../../hooks/useUploadDeImagem";
import { ControlAreaMobile } from "./ControlAreaMobile";
import { PreviewAreaMobile } from "./PreviewAreaMobile";

const Container = styled.div`
  display: flex;
  flex-direction: column;
  height: 100dvh;
  width: 100vw;
  overflow: hidden;
  background-color: ${({ theme }) => theme.colors.background};
`;

const Header = styled.header`
  height: 70px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 1.5rem;
  background-color: ${({ theme }) => theme.colors.background};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  z-index: 10;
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

  return (
    <Container>
      <Header>
        <Logo width="84px" />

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
            <Button onClick={openFilePicker} title="Trocar imagem">
              <Icone name="imagem" />
              <Text
                as="span"
                size="0.8rem"
                style={{
                  maxWidth: "80px",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  lineHeight: 1.4,
                }}
              >
                {imageName || "Imagem"}
              </Text>
            </Button>
            <Button
              isSquare
              aria-label="Remover imagem"
              onClick={handleRemoveImage}
            >
              <Icone name="remover" />
            </Button>
          </Box>
        ) : (
          <Button onClick={openFilePicker}>
            <Icone name="enviar" />
            Enviar imagem
          </Button>
        )}
      </Header>

      <PreviewAreaMobile />

      <ControlAreaMobile />
    </Container>
  );
};
