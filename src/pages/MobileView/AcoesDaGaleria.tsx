import React from "react";
import styled from "styled-components";
import { Button, Icone } from "../../components";
import { useUploadDeImagem } from "../../hooks/useUploadDeImagem";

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

export const AcoesDaGaleria: React.FC = () => {
  const {
    hasImage,
    imageName,
    fileInputRef,
    openFilePicker,
    handleImageUpload,
    handleRemoveImage,
  } = useUploadDeImagem();

  return (
    <>
      <input
        type="file"
        accept="image/*"
        aria-label="Enviar imagem"
        ref={fileInputRef}
        style={{ display: "none" }}
        onChange={handleImageUpload}
      />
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
    </>
  );
};
