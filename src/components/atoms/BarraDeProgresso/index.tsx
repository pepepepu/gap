import React from "react";
import styled from "styled-components";

interface BarraDeProgressoProps {
  label: string;
  value: number;
}

const Track = styled.div`
  width: 100%;
  height: 12px;
  border: 1px solid ${({ theme }) => theme.colors.ink};
  background-color: ${({ theme }) => theme.colors.surface};
`;

const Fill = styled.div`
  width: 100%;
  height: 100%;
  background-color: ${({ theme }) => theme.colors.ink};
  transform-origin: left;
`;

const BarraDeProgresso: React.FC<BarraDeProgressoProps> = ({
  label,
  value,
}) => (
  <Track
    role="progressbar"
    aria-label={label}
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={Math.round(value * 100)}
  >
    <Fill style={{ transform: `scaleX(${value})` }} />
  </Track>
);

export default BarraDeProgresso;
