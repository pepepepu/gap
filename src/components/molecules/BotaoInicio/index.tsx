import React from "react";
import styled from "styled-components";
import { goHome } from "../../../hooks/useNavegacao";
import { Icone, Logo } from "../../atoms";

interface BotaoInicioProps {
  logoWidth: string;
}

const HomeButton = styled.button`
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 44px;
  border: none;
  background: transparent;
  color: ${({ theme }) => theme.colors.ink};
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;

  & > :first-child {
    flex-shrink: 0;
  }

  &:active > :first-child {
    transform: translateX(-3px);
  }

  @media (hover: hover) {
    &:hover > :first-child {
      transform: translateX(-3px);
    }
  }

  @media (max-width: 350px) {
    & > svg:last-child {
      width: 56px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    &&:active > :first-child,
    &&:hover > :first-child {
      transform: none;
    }
  }
`;

const BotaoInicio: React.FC<BotaoInicioProps> = ({ logoWidth }) => (
  <HomeButton
    type="button"
    aria-label="Voltar à tela inicial"
    title="Voltar à tela inicial"
    onClick={goHome}
  >
    <Icone name="voltar" size="14px" />
    <Logo width={logoWidth} />
  </HomeButton>
);

export default BotaoInicio;
