import React from "react";
import styled from "styled-components";

const Bar = styled.div`
  display: flex;
  gap: 3px;
`;

const Mark = styled.span<{ $color: "cyan" | "magenta" | "yellow" | "ink" }>`
  width: 8px;
  height: 8px;
  background-color: ${({ theme, $color }) => theme.colors[$color]};
`;

const BarraCMY: React.FC = () => (
  <Bar aria-hidden="true">
    <Mark $color="cyan" />
    <Mark $color="magenta" />
    <Mark $color="yellow" />
    <Mark $color="ink" />
  </Bar>
);

export default BarraCMY;
