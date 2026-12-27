import React, { useState } from "react";
import { Box, Button, Confirmacao, Icone, Text } from "../../components";
import { useUploadDeImagem } from "../../hooks/useUploadDeImagem";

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
        <Box display="flex" flexDirection="column" gap="8px">
          <Button fullWidth onClick={openFilePicker} title="Trocar imagem">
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
          <Button fullWidth onClick={() => setIsDiscarding(true)}>
            <Icone name="remover" />
            Apagar rascunho
          </Button>
        </Box>
      ) : (
        <Button fullWidth onClick={openFilePicker}>
          <Icone name="enviar" />
          Enviar imagem
        </Button>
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
