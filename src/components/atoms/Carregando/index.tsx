import React from "react";
import styled, { keyframes } from "styled-components";

const pulse = keyframes`
  0%, 100% {
    opacity: 0.3;
  }
  50% {
    opacity: 1;
  }
`;

const Container = styled.span`
  display: flex;
  gap: 3px;
`;

const Block = styled.span<{ $delay: number }>`
  width: 5px;
  height: 5px;
  background-color: currentColor;
  animation: ${pulse} 0.9s ease-in-out infinite;
  animation-delay: ${({ $delay }) => $delay}s;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Carregando: React.FC = () => (
  <Container aria-hidden="true">
    <Block $delay={0} />
    <Block $delay={0.15} />
    <Block $delay={0.3} />
  </Container>
);

export default Carregando;
