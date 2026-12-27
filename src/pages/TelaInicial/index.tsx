import React, { useEffect, useRef } from "react";
import styled from "styled-components";
import { version } from "../../../package.json";
import { Logo, Marcador } from "../../components";
import { getModes } from "../../constants/modos";
import { openMode } from "../../hooks/useNavegacao";
import { useTemporada } from "../../hooks/useTemporada";
import { useLacunaStore } from "../../store/useLacunaStore";
import { coverNote, coverScreen, coverTitle } from "../../styles/capa";
import { isInstagram } from "../../utils/navegador";

const Container = styled.main`
  ${coverScreen}
`;

const Version = styled.p`
  ${coverNote}
  margin-top: 10px;
`;

const Options = styled.ul`
  align-self: center;
  justify-self: start;
`;

const Name = styled.span`
  padding: 0 0.1em;
  text-decoration-thickness: 2px;
  text-underline-offset: 0.2em;
`;

const Option = styled.button`
  ${coverTitle}
  display: flex;
  align-items: center;
  gap: 0.4em;
  min-height: max(44px, 1.7em);
  border: none;
  background: transparent;
  color: inherit;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;

  &:focus-visible {
    outline-offset: 0.2em;
  }

  &:focus-visible ${Name} {
    text-decoration-line: underline;
  }

  &:focus-visible [data-delimitador="inicio"] {
    transform: translateX(-0.12em);
  }

  &:focus-visible [data-delimitador="fim"] {
    transform: translateX(0.12em);
  }

  @media (hover: hover) {
    &:hover ${Name} {
      text-decoration-line: underline;
    }

    &:hover [data-delimitador="inicio"] {
      transform: translateX(-0.12em);
    }

    &:hover [data-delimitador="fim"] {
      transform: translateX(0.12em);
    }
  }

  &:active ${Name} {
    background-color: ${({ theme }) => theme.colors.ink};
    color: ${({ theme }) => theme.colors.surface};
    text-decoration-line: none;
  }

  @media (prefers-reduced-motion: reduce) {
    && [data-delimitador] {
      transform: none;
    }
  }
`;

const Detail = styled.span`
  ${coverNote}
  font-weight: 400;
`;

const BrowserNote = styled.p`
  max-width: 420px;
  margin-bottom: 16px;
  padding: 10px 12px;
  border: 1px solid ${({ theme }) => theme.colors.ink};
  background-color: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.ink};
  font-size: 0.8rem;
  line-height: 1.4;
`;

const Footer = styled.footer`
  ${coverNote}
  text-wrap: balance;
`;

export const TelaInicial: React.FC = () => {
  const season = useTemporada();
  const lastMode = useLacunaStore((state) => state.lastMode);
  const lastOptionRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    lastOptionRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <Container>
      <header>
        <h1>
          <Logo width="96px" />
        </h1>
        <Version>v{version}</Version>
      </header>

      <Options>
        {getModes(season).map((mode) => (
          <li key={mode.id}>
            <Option
              type="button"
              ref={mode.id === lastMode ? lastOptionRef : undefined}
              onClick={() => openMode(mode.id)}
            >
              <Marcador mode={mode} />
              <Name>{mode.name}</Name>
              {mode.detail && <Detail>{mode.detail}</Detail>}
            </Option>
          </li>
        ))}
      </Options>

      <Footer>
        {isInstagram() && (
          <BrowserNote>
            Você está no navegador do Instagram, que pode não salvar arquivos.
            Para garantir, toque nos três pontos e abra no navegador do celular.
          </BrowserNote>
        )}
        2026 todos os direitos reservados, desenvolvido por PP :p
      </Footer>
    </Container>
  );
};
