import React, { useState } from "react";
import styled from "styled-components";
import { Button, Confirmacao, Icone } from "../../components";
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
    handleDiscard,
  } = useUploadDeImagem();
  const [isDiscarding, setIsDiscarding] = useState(false);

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
            aria-label="Apagar rascunho"
            title="Apagar rascunho"
            onClick={() => setIsDiscarding(true)}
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
      {isDiscarding && (
        <Confirmacao
          title="Apagar rascunho?"
          description="A foto, o texto e os ajustes serão apagados deste aparelho."
          confirmLabel="Apagar"
          cancelLabel="Continuar"
          onConfirm={() => {
            setIsDiscarding(false);
            void handleDiscard();
          }}
          onCancel={() => setIsDiscarding(false)}
        />
      )}
    </>
  );
};
