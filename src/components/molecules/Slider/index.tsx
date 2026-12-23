import React, { useId } from "react";
import styled, { css } from "styled-components";
import { LABEL_COLUMN, onMobile } from "../../../styles/mobile";
import { Button, Icone, Rotulo } from "../../atoms";

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;

  ${onMobile} {
    display: grid;
    grid-template-columns: ${LABEL_COLUMN} 44px 1fr 44px 28px;
    align-items: center;
    gap: 0;
  }
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;

  ${onMobile} {
    display: contents;
  }
`;

const Value = styled.span`
  font-size: 0.85rem;
  font-weight: 600;

  ${onMobile} {
    order: 1;
    font-size: 0.75rem;
    font-weight: 500;
    text-align: right;
  }
`;

const Controls = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;

  ${onMobile} {
    display: contents;
  }
`;

const trackStyles = css`
  height: var(--track-height);
  border: none;
  border-radius: var(--track-radius);
  background: linear-gradient(
    to right,
    var(--track-active) var(--progress),
    var(--track-rest) var(--progress)
  );
`;

const thumbStyles = css`
  width: 20px;
  height: 20px;
  border: 1px solid ${({ theme }) => theme.colors.ink};
  border-radius: var(--thumb-radius);
  background: ${({ theme }) => theme.colors.cyan};
  cursor: grab;
`;

const RangeInput = styled.input`
  --track-height: 4px;
  --track-radius: 0;
  --track-active: ${({ theme }) => theme.colors.ink};
  --track-rest: ${({ theme }) => theme.colors.muted};
  --thumb-radius: 0;

  flex: 1;
  min-width: 0;
  height: 44px;
  appearance: none;
  background: transparent;
  cursor: pointer;

  ${onMobile} {
    --track-height: 3px;
    --track-radius: 3px;
    --track-active: ${({ theme }) => theme.colors.cyan};
    --track-rest: ${({ theme }) => theme.colors.border};
    --thumb-radius: 50%;
  }

  &::-webkit-slider-runnable-track {
    ${trackStyles}
  }

  &::-moz-range-track {
    ${trackStyles}
  }

  &::-webkit-slider-thumb {
    appearance: none;
    margin-top: calc((var(--track-height) - 20px) / 2);
    ${thumbStyles}
  }

  &::-moz-range-thumb {
    box-sizing: border-box;
    ${thumbStyles}
  }
`;

interface SliderProps {
  label: string;
  mobileLabel?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}

const Slider: React.FC<SliderProps> = ({
  label,
  mobileLabel,
  value,
  min,
  max,
  step = 1,
  onChange,
}) => {
  const id = useId();
  const progress = max > min ? ((value - min) / (max - min)) * 100 : 0;

  return (
    <Container>
      <Header>
        <label htmlFor={id}>
          <Rotulo label={label} mobileLabel={mobileLabel} />
        </label>
        <Value>{value}</Value>
      </Header>
      <Controls>
        <Button
          isSquare
          isQuietOnMobile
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
          isQuietOnMobile
          aria-label={`Aumentar ${label}`}
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + step))}
        >
          <Icone name="mais" size="1rem" />
        </Button>
      </Controls>
    </Container>
  );
};

export default Slider;
