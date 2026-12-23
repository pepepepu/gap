import React, { useId } from "react";
import styled, { css } from "styled-components";
import { Box, Button, Icone, Text } from "../../atoms";

const trackStyles = css`
  height: 4px;
  border: none;
  background: linear-gradient(
    to right,
    ${({ theme }) => theme.colors.ink} var(--progress),
    ${({ theme }) => theme.colors.muted} var(--progress)
  );
`;

const thumbStyles = css`
  width: 20px;
  height: 20px;
  border: 1px solid ${({ theme }) => theme.colors.ink};
  border-radius: 0;
  background: ${({ theme }) => theme.colors.cyan};
  cursor: grab;
`;

const RangeInput = styled.input`
  flex: 1;
  min-width: 0;
  height: 44px;
  appearance: none;
  background: transparent;
  cursor: pointer;

  &::-webkit-slider-runnable-track {
    ${trackStyles}
  }

  &::-moz-range-track {
    ${trackStyles}
  }

  &::-webkit-slider-thumb {
    appearance: none;
    margin-top: -8px;
    ${thumbStyles}
  }

  &::-moz-range-thumb {
    box-sizing: border-box;
    ${thumbStyles}
  }
`;

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}

const Slider: React.FC<SliderProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
}) => {
  const id = useId();
  const progress = max > min ? ((value - min) / (max - min)) * 100 : 0;

  return (
    <Box flexDirection="column" gap="4px" display="flex">
      <Box display="flex" justifyContent="space-between" alignItems="center">
        <label htmlFor={id}>
          <Text as="span" size="0.85rem" weight="600">
            {label}
          </Text>
        </label>
        <Text size="0.85rem" weight="600">
          {value}
        </Text>
      </Box>
      <Box display="flex" alignItems="center" gap="0.75rem">
        <Button
          isSquare
          aria-label={`Diminuir ${label}`}
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - step))}
        >
          <Icone name="menos" size="1rem" />
        </Button>
        <RangeInput
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          style={{ "--progress": `${progress}%` } as React.CSSProperties}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        <Button
          isSquare
          aria-label={`Aumentar ${label}`}
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + step))}
        >
          <Icone name="mais" size="1rem" />
        </Button>
      </Box>
    </Box>
  );
};

export default Slider;
