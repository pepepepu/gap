import React, { useEffect, useRef } from "react";
import styled from "styled-components";
import { cancelExit, confirmExit } from "../../../hooks/useNavegacao";
import { useLacunaStore } from "../../../store/useLacunaStore";
import { useRetrospectivaStore } from "../../../store/useRetrospectivaStore";
import { Button, Text } from "../../atoms";

const Dialog = styled.dialog`
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(320px, calc(100vw - 2rem));
  border: 1px solid ${({ theme }) => theme.colors.ink};
  padding: 16px;
  background-color: ${({ theme }) => theme.colors.background};
  color: ${({ theme }) => theme.colors.ink};

  &[open] {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  &::backdrop {
    background-color: rgba(20, 20, 22, 0.6);
  }
`;

const Title = styled.h2`
  font-size: 1rem;
  font-weight: 700;
`;

const Actions = styled.div`
  display: flex;
  gap: 8px;

  & > button {
    flex: 1 1 0;
    padding: 0 8px;
  }
`;

export const ConfirmacaoDeSaida: React.FC = () => {
  const isOpen = useLacunaStore((state) => state.isConfirmingExit);
  const hasVideo = useRetrospectivaStore(
    (state) => state.processing === "video",
  );
  const dialogRef = useRef<HTMLDialogElement>(null);
  const continueRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    dialogRef.current?.showModal();
    continueRef.current?.focus();
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <Dialog
      ref={dialogRef}
      aria-labelledby="titulo-saida"
      aria-describedby="texto-saida"
      onCancel={(event) => {
        event.preventDefault();
        cancelExit();
      }}
    >
      <Title id="titulo-saida">Sair da Retrospectiva?</Title>
      <Text id="texto-saida" size="0.8125rem" style={{ lineHeight: 1.5 }}>
        {hasVideo
          ? "As fotos e o vídeo que você não salvou serão descartados."
          : "As fotos serão descartadas."}
      </Text>
      <Actions>
        <Button onClick={confirmExit}>Sair</Button>
        <Button ref={continueRef} variant="primary" onClick={cancelExit}>
          Continuar
        </Button>
      </Actions>
    </Dialog>
  );
};
