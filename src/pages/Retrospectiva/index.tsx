import React, { useEffect, useRef } from "react";
import styled from "styled-components";
import { BotaoInicio, Marcador } from "../../components";
import { RETROSPECTIVE_MODE } from "../../constants/modos";
import { coverNote, coverScreen, coverTitle } from "../../styles/capa";

const Container = styled.main`
  ${coverScreen}
`;

const Title = styled.h1`
  ${coverTitle}
  align-self: center;
  justify-self: start;
  display: flex;
  align-items: center;
  gap: 0.5em;
  font-weight: 500;
  white-space: nowrap;

  &:focus {
    outline: none;
  }
`;

const Year = styled.span`
  ${coverNote}
  font-weight: 400;
`;

export const Retrospectiva: React.FC = () => {
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <Container>
      <header>
        <BotaoInicio mode={RETROSPECTIVE_MODE} logoWidth="96px" />
      </header>
      <Title ref={titleRef} tabIndex={-1}>
        <Marcador mode={RETROSPECTIVE_MODE} />
        {RETROSPECTIVE_MODE.name}
        <Year>{RETROSPECTIVE_MODE.detail}</Year>
      </Title>
    </Container>
  );
};
