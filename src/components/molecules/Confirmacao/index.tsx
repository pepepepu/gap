import React, { useEffect, useId, useRef } from "react";
import styled from "styled-components";
import { Button, Text } from "../../atoms";

interface ConfirmacaoProps {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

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

const Confirmacao: React.FC<ConfirmacaoProps> = ({
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}) => {
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    dialogRef.current?.showModal();
    cancelRef.current?.focus();
  }, []);

  return (
    <Dialog
      ref={dialogRef}
      aria-labelledby={`${id}-titulo`}
      aria-describedby={`${id}-texto`}
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
    >
      <Title id={`${id}-titulo`}>{title}</Title>
      <Text id={`${id}-texto`} size="0.8125rem" style={{ lineHeight: 1.5 }}>
        {description}
      </Text>
      <Actions>
        <Button onClick={onConfirm}>{confirmLabel}</Button>
        <Button ref={cancelRef} variant="primary" onClick={onCancel}>
          {cancelLabel}
        </Button>
      </Actions>
    </Dialog>
  );
};

export default Confirmacao;
