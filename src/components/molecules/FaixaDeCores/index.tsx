import React from "react";
import styled from "styled-components";
import type { ColorSwatch } from "../../../constants/cores";
import { onMobile } from "../../../styles/mobile";
import { getReadableColor } from "../../../utils/cor";
import { Icone } from "../../atoms";
import CampoHex from "../CampoHex";
import FaixaRolavel from "../FaixaRolavel";

interface FaixaDeCoresProps {
  label: string;
  value: string;
  colors: ColorSwatch[];
  onChange: (color: string) => void;
  children?: React.ReactNode;
}

const Swatches = styled(FaixaRolavel)`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;

  ${onMobile} {
    flex-wrap: nowrap;
  }
`;

const Swatch = styled.button<{ $color: string; $isActive: boolean }>`
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid ${({ theme }) => theme.colors.muted};
  background-color: ${({ $color }) => $color};
  color: ${({ $color }) => getReadableColor($color)};
  box-shadow: ${({ theme, $isActive }) =>
    $isActive
      ? `inset 0 0 0 2px ${theme.colors.ink}, inset 0 0 0 4px ${theme.colors.surface}`
      : "none"};
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
`;

const Row = styled.div`
  display: flex;
  gap: 8px;
`;

const FaixaDeCores: React.FC<FaixaDeCoresProps> = ({
  label,
  value,
  colors,
  onChange,
  children,
}) => (
  <>
    <Swatches role="group" aria-label={label}>
      {colors.map((color) => {
        const isActive = color.value === value;
        return (
          <Swatch
            key={color.value}
            type="button"
            $color={color.value}
            $isActive={isActive}
            aria-pressed={isActive}
            aria-label={`${color.name}, ${color.value}`}
            title={color.name}
            onClick={() => onChange(color.value)}
          >
            {isActive && <Icone name="confirmar" size="1.1rem" />}
          </Swatch>
        );
      })}
    </Swatches>
    <Row>
      <CampoHex key={label} label={label} value={value} onChange={onChange} />
      {children}
    </Row>
  </>
);

export default FaixaDeCores;
