import React from "react";
import styled from "styled-components";
import { getGeometry } from "../../../render/geometria";
import {
  selectShowsExample,
  useLacunaStore,
} from "../../../store/useLacunaStore";

const Label = styled.span`
  position: absolute;
  margin: 8px;
  padding: 4px 8px;
  border: 1px solid ${({ theme }) => theme.colors.ink};
  background-color: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.ink};
  font-size: 0.75rem;
  font-weight: 600;
  pointer-events: none;
`;

export const EtiquetaDeExemplo: React.FC = () => {
  const isVisible = useLacunaStore(selectShowsExample);
  const format = useLacunaStore((state) => state.format);
  const orientation = useLacunaStore((state) => state.orientation);
  const order = useLacunaStore((state) => state.order);

  if (!isVisible) return null;

  const { width, height, image } = getGeometry(format, orientation, order);

  return (
    <Label
      style={{
        left: `${(image.x / width) * 100}%`,
        bottom: `${100 - ((image.y + image.height) / height) * 100}%`,
      }}
    >
      Exemplo
    </Label>
  );
};
