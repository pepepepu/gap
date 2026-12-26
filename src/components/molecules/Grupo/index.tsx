import React from "react";
import styled from "styled-components";
import { stackedGroup } from "../../../styles/mobile";
import { Rotulo } from "../../atoms";

interface GrupoProps {
  label: string;
  mobileLabel?: string;
  children: React.ReactNode;
}

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  ${stackedGroup}
`;

const Grupo: React.FC<GrupoProps> = ({ label, mobileLabel, children }) => (
  <Container role="group" aria-label={label}>
    <Rotulo label={label} mobileLabel={mobileLabel} />
    {children}
  </Container>
);

export default Grupo;
