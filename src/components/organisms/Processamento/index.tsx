import React from "react";
import styled from "styled-components";
import { BarraDeProgresso, Button, Carregando } from "../../atoms";

interface ProcessamentoProps {
  label: string;
  detail?: string;
  progress?: number;
  onCancel?: () => void;
}

const Container = styled.div`
  position: absolute;
  top: 50%;
  left: 50%;
  z-index: 3;
  width: min(240px, calc(100% - 2rem));
  padding: 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  border: 1px solid ${({ theme }) => theme.colors.ink};
  background-color: ${({ theme }) => theme.colors.background};
  transform: translate(-50%, -50%);
`;

const Label = styled.p`
  font-size: 0.8125rem;
  font-weight: 600;
  text-align: center;
  font-variant-numeric: tabular-nums;
`;

export const Processamento: React.FC<ProcessamentoProps> = ({
  label,
  detail,
  progress,
  onCancel,
}) => (
  <Container>
    <Carregando size="medio" label={label} />
    <Label aria-hidden="true">{detail ?? label}</Label>
    {progress !== undefined && (
      <BarraDeProgresso label={label} value={progress} />
    )}
    {onCancel && (
      <Button fullWidth onClick={onCancel}>
        Cancelar
      </Button>
    )}
  </Container>
);
