import React, { useState } from "react";
import { Box, Button, Confirmacao, Icone, Text } from "../../components";
import { useUploadDeImagem } from "../../hooks/useUploadDeImagem";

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
        <Box display="flex" flexDirection="column" gap="8px">
          <Button fullWidth onClick={openFilePicker} title="Trocar mídia">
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
              {mediaName || "Mídia selecionada"}
            </Text>
          </Button>
          <Button fullWidth onClick={() => setIsDiscarding(true)}>
            <Icone name="remover" />
            Apagar rascunho
          </Button>
        </Box>
      ) : (
        <Button fullWidth onClick={openFilePicker}>
          <Icone name="enviar" />
          Enviar foto ou vídeo
        </Button>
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
