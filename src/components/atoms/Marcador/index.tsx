import React from "react";
import styled from "styled-components";
import type { Mode } from "../../../constants/modos";

interface MarcadorProps {
  mode: Mode;
}

const Container = styled.span`
  flex-shrink: 0;
  display: inline-grid;
  grid-template-columns: 0.6em 0.66em 0.6em;
  align-items: center;
  justify-items: center;
  gap: 0.06em;
  font-weight: 400;
`;

const Block = styled.span<{ $color: string }>`
  width: 0.66em;
  height: 0.66em;
  background-color: ${({ $color }) => $color};
  forced-color-adjust: none;
`;

const Marcador: React.FC<MarcadorProps> = ({ mode }) => (
  <Container aria-hidden="true">
    <span data-delimitador="inicio">{mode.delimiters[0]}</span>
    <Block $color={mode.color} />
    <span data-delimitador="fim">{mode.delimiters[1]}</span>
  </Container>
);

export default Marcador;
