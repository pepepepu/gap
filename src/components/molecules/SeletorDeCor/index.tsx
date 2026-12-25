import React, { useId } from "react";
import styled from "styled-components";
import type { SwatchGroup } from "../../../constants/cores";
import { onMobile } from "../../../styles/mobile";
import { getReadableColor } from "../../../utils/cor";
import { Icone, Text } from "../../atoms";
import CampoHex from "../CampoHex";

interface SeletorDeCorProps {
  label: string;
  value: string;
  onChange: (color: string) => void;
  groups: SwatchGroup[];
  action?: React.ReactNode;
  children?: React.ReactNode;
}

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1rem;
  width: 100%;
`;

const Toolbar = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

const Group = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const Swatches = styled.div`
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 56px));
  gap: 6px;
`;

const Swatch = styled.label<{ $color: string }>`
  position: relative;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: ${({ $color }) => $color};
  color: ${({ $color }) => getReadableColor($color)};
  border: 1px solid ${({ theme }) => theme.colors.muted};
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;

  svg {
    opacity: 0;
  }

  &:has(:checked) {
    border-color: ${({ theme }) => theme.colors.ink};
    box-shadow:
      inset 0 0 0 1px ${({ theme }) => theme.colors.ink},
      inset 0 0 0 3px ${({ theme }) => theme.colors.surface};

    svg {
      opacity: 1;
    }
  }

  &:has(:focus-visible) {
    outline: 2px solid ${({ theme }) => theme.colors.blue};
    outline-offset: 2px;
  }

  ${onMobile} {
    height: 44px;

    &:not(:has(:checked)) {
      border-color: rgba(20, 20, 22, 0.24);
    }
  }
`;

const Radio = styled.input`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
`;

const SeletorDeCor: React.FC<SeletorDeCorProps> = ({
  label,
  value,
  onChange,
  groups,
  action,
  children,
}) => {
  const id = useId();
  const visibleGroups = groups.filter((group) => group.colors.length > 0);

  return (
    <Container>
      <Toolbar>
        {children}
        <CampoHex key={label} label={label} value={value} onChange={onChange} />
      </Toolbar>

      {action}

      {visibleGroups.map((group) => (
        <Group key={group.id}>
          {visibleGroups.length > 1 && (
            <Text size="0.75rem" color="muted">
              {group.label}
            </Text>
          )}
          <Swatches role="radiogroup" aria-label={`${label}: ${group.label}`}>
            {group.colors.map((color) => (
              <Swatch key={color.value} $color={color.value} title={color.name}>
                <Radio
                  type="radio"
                  name={`${id}-${group.id}`}
                  aria-label={`${color.name}, ${color.value}`}
                  value={color.value}
                  checked={color.value === value}
                  onChange={() => onChange(color.value)}
                />
                <Icone name="confirmar" size="1.1rem" />
              </Swatch>
            ))}
          </Swatches>
        </Group>
      ))}
    </Container>
  );
};

export default SeletorDeCor;
