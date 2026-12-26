import React from "react";
import { Box, Button, Icone, Text } from "../../components";
import { useUploadDeImagem } from "../../hooks/useUploadDeImagem";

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
        </Box>
      ) : (
        <Button fullWidth onClick={openFilePicker}>
          <Icone name="enviar" />
          Enviar imagem
        </Button>
      )}
    </>
  );
};
