import React, { useEffect, useState } from "react";
import styled from "styled-components";
import {
  GALLERY_MODE,
  LIVE_MODE,
  RETROSPECTIVE_MODE,
  TRACE_MODE,
} from "../../../constants/modos";

interface CarregandoProps {
  label?: string;
  size?: "pequeno" | "medio";
}

const GRID_SIZE = 9;
const CELL_COUNT = GRID_SIZE ** 2;
const GAP = 1;
const CELLS = { pequeno: 2, medio: 4 };
const STEP_DURATION = 110;
const STEP_JUMP = 31;
const STEPS_PER_COLOR = 6;
const COLORS = [TRACE_MODE, LIVE_MODE, GALLERY_MODE, RETROSPECTIVE_MODE].map(
  ({ color }) => color,
);

const Status = styled.span`
  flex-shrink: 0;
  display: inline-flex;
`;

const Grid = styled.svg`
  display: block;
  flex-shrink: 0;
  shape-rendering: crispEdges;
`;

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const Carregando: React.FC<CarregandoProps> = ({ label, size = "pequeno" }) => {
  const [step, setStep] = useState(0);
  const cell = CELLS[size];
  const pitch = cell + GAP;
  const side = GRID_SIZE * pitch - GAP;
  const active = (step * STEP_JUMP + (CELL_COUNT - 1) / 2) % CELL_COUNT;
  const color = COLORS[Math.floor(step / STEPS_PER_COLOR) % COLORS.length];

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const intervalId = setInterval(
      () => setStep((current) => current + 1),
      STEP_DURATION,
    );
    return () => clearInterval(intervalId);
  }, []);

  const grid = (
    <Grid
      width={side}
      height={side}
      viewBox={`0 0 ${side} ${side}`}
      aria-hidden="true"
      data-passo={step}
    >
      {Array.from({ length: CELL_COUNT }, (_, index) => (
        <rect
          key={index}
          x={(index % GRID_SIZE) * pitch}
          y={Math.floor(index / GRID_SIZE) * pitch}
          width={cell}
          height={cell}
          fill={index === active ? color : "currentColor"}
          fillOpacity={index === active ? 1 : 0.26}
        />
      ))}
    </Grid>
  );

  return label ? (
    <Status role="status" aria-live="polite" aria-label={label}>
      {grid}
    </Status>
  ) : (
    grid
  );
};

export default Carregando;
