import React from "react";
import styled from "styled-components";
import Icone from "../Icone";
import type { IconName } from "../Icone/icones";

interface AmostraPadraoProps {
  label: string;
  icon: IconName;
  isActive: boolean;
  onClick: () => void;
}

const Swatch = styled.button<{ $isActive: boolean }>`
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid ${({ theme }) => theme.colors.muted};
  background-color: ${({ theme, $isActive }) =>
    $isActive ? theme.colors.ink : theme.colors.surface};
  color: ${({ theme, $isActive }) =>
    $isActive ? theme.colors.surface : theme.colors.ink};
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
`;

const AmostraPadrao: React.FC<AmostraPadraoProps> = ({
  label,
  icon,
  isActive,
  onClick,
}) => (
  <Swatch
    type="button"
    $isActive={isActive}
    aria-pressed={isActive}
    aria-label={label}
    title={label}
    onClick={onClick}
  >
    <Icone name={icon} size="1.25rem" />
  </Swatch>
);

export default AmostraPadrao;
