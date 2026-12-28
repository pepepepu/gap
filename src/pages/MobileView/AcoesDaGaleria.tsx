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
    hasMedia,
    isVideo,
    isBusy,
    mediaName,
    fileInputRef,
    openFilePicker,
    handleUpload,
    handleDiscard,
  } = useUploadDeImagem();
  const [isDiscarding, setIsDiscarding] = useState(false);

  return (
    <>
      <input
        type="file"
        accept="image/*,video/*"
        aria-label="Enviar foto ou vídeo"
        disabled={isBusy}
        ref={fileInputRef}
        style={{ display: "none" }}
        onChange={handleUpload}
      />
      {hasMedia ? (
        <>
          <HeaderButton
            isQuietOnMobile
            disabled={isBusy}
            aria-label={`Trocar mídia: ${mediaName}`}
            title="Trocar mídia"
            onClick={openFilePicker}
          >
            <Icone name="imagem" />
            <FileName>{mediaName}</FileName>
          </HeaderButton>
          <Button
            isSquare
            isQuietOnMobile
            disabled={isBusy}
            aria-label="Apagar rascunho"
            title="Apagar rascunho"
            onClick={() => setIsDiscarding(true)}
          >
            <Icone name="remover" />
          </Button>
        </>
      ) : (
        <UploadButton
          aria-label="Enviar foto ou vídeo"
          disabled={isBusy}
          onClick={openFilePicker}
        >
          <Icone name="enviar" />
          Enviar
        </UploadButton>
      )}
      {isDiscarding && (
        <Confirmacao
          title="Apagar rascunho?"
          description={`${isVideo ? "O vídeo" : "A foto"}, o texto e os ajustes serão apagados deste aparelho.`}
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
