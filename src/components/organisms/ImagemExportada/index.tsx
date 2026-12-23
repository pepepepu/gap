import React, { useEffect, useRef } from "react";
import styled, { keyframes } from "styled-components";
import { useLacunaStore } from "../../../store/useLacunaStore";
import { Icone, Text } from "../../atoms";

const fadeIn = keyframes`
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
`;

const Dialog = styled.dialog`
  position: fixed;
  inset: 0;
  width: 100vw;
  max-width: none;
  height: 100dvh;
  max-height: none;
  border: none;
  background-color: rgba(20, 20, 22, 0.94);
  color: ${({ theme }) => theme.colors.surface};
  animation: ${fadeIn} 0.3s ease;

  &[open] {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 24px;
  }
`;

const CloseButton = styled.button`
  position: absolute;
  top: calc(12px + env(safe-area-inset-top, 0px));
  right: 12px;
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  color: inherit;
  cursor: pointer;

  &:focus-visible {
    outline-color: ${({ theme }) => theme.colors.cyan};
  }
`;

const Art = styled.img`
  max-width: 85%;
  max-height: 70dvh;
`;

export const ImagemExportada: React.FC = () => {
  const exportedArt = useLacunaStore((state) => state.exportedArt);
  const setExportedArt = useLacunaStore((state) => state.setExportedArt);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (exportedArt && dialog && !dialog.open) dialog.showModal();
  }, [exportedArt]);

  if (!exportedArt) return null;

  const handleClose = () => {
    setExportedArt(null);
    URL.revokeObjectURL(exportedArt);
  };

  return (
    <Dialog ref={dialogRef} aria-label="Arte exportada" onClose={handleClose}>
      <CloseButton
        type="button"
        aria-label="Fechar"
        onClick={() => dialogRef.current?.close()}
      >
        <Icone name="fechar" size="1.5rem" />
      </CloseButton>
      <Art src={exportedArt} alt="Arte exportada" />
      <Text
        size="1rem"
        weight="500"
        align="center"
        style={{ maxWidth: "80%", lineHeight: 1.3 }}
      >
        Pressione e segure a imagem acima para salvar em suas Fotos.
      </Text>
    </Dialog>
  );
};
