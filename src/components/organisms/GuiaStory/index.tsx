import React from "react";
import styled from "styled-components";
import { STORY_MARGINS, VIDEO_SIZE } from "../../../constants/retrospectiva";
import { theme } from "../../../styles/theme";

const { width, height } = VIDEO_SIZE;
const { top, bottom, side } = STORY_MARGINS;
const BANDS = [
  { x: 0, y: 0, width, height: top },
  { x: 0, y: height - bottom, width, height: bottom },
  { x: 0, y: top, width: side, height: height - top - bottom },
  { x: width - side, y: top, width: side, height: height - top - bottom },
];

const Guide = styled.svg`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  max-width: ${width}px;
  max-height: ${height}px;
  margin: auto;
  pointer-events: none;
`;

export const GuiaStory: React.FC = () => (
  <Guide
    viewBox={`0 0 ${width} ${height}`}
    aria-hidden="true"
    data-guia="story"
  >
    {BANDS.map((band) => (
      <rect
        key={`${band.x}-${band.y}`}
        {...band}
        fill={theme.colors.ink}
        fillOpacity={0.24}
      />
    ))}
    <rect
      x={side}
      y={top}
      width={width - side * 2}
      height={height - top - bottom}
      fill="none"
      stroke={theme.colors.cyan}
      strokeWidth={6}
      strokeDasharray="24 16"
    />
  </Guide>
);
