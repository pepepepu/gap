import React from "react";
import styled from "styled-components";
import { stackedGroup } from "../../../styles/mobile";
import { Rotulo } from "../../atoms";

interface GrupoProps {
  label: string;
  mobileLabel?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  ${stackedGroup}
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  height: 28px;
`;

const Grupo: React.FC<GrupoProps> = ({
  label,
  mobileLabel,
  action,
  children,
}) => (
  <Container role="group" aria-label={label}>
    {action ? (
      <Header>
        <Rotulo label={label} mobileLabel={mobileLabel} />
        {action}
      </Header>
    ) : (
      <Rotulo label={label} mobileLabel={mobileLabel} />
    )}
    {children}
  </Container>
);

export default Grupo;
