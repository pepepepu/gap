import React from "react";
import styled from "styled-components";
import { DEFAULT_PHOTO_VIEW } from "../../../constants/composicao";
import { getGeometry } from "../../../render/geometria";
import { selectIsBusy, useLacunaStore } from "../../../store/useLacunaStore";

const VISIBLE_ZOOM = 1.05;

const ResetButton = styled.button`
  position: absolute;
  width: 56px;
  height: 44px;
  padding: 8px 4px;
  border: none;
  background: transparent;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
`;

const Value = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  background-color: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.ink};
  color: ${({ theme }) => theme.colors.ink};
  font-family: ${({ theme }) => theme.fonts.body};
  font-size: 0.75rem;
  font-weight: 600;
`;

export const IndicadorDeZoom: React.FC = () => {
  const zoom = useLacunaStore((state) => state.photoView.zoom);
  const format = useLacunaStore((state) => state.format);
  const orientation = useLacunaStore((state) => state.orientation);
  const order = useLacunaStore((state) => state.order);
  const isBusy = useLacunaStore(selectIsBusy);
  const setPhotoView = useLacunaStore((state) => state.setPhotoView);

  if (zoom < VISIBLE_ZOOM) return null;

  const { width, height, image } = getGeometry(format, orientation, order);
  const label = `${zoom.toFixed(1).replace(".", ",")}×`;

  return (
    <ResetButton
      type="button"
      disabled={isBusy}
      title="Voltar ao enquadramento original"
      aria-label={`Zoom da foto em ${label}. Voltar ao enquadramento original`}
      style={{
        right: `${100 - ((image.x + image.width) / width) * 100}%`,
        bottom: `${100 - ((image.y + image.height) / height) * 100}%`,
      }}
      onClick={() => setPhotoView(DEFAULT_PHOTO_VIEW)}
    >
      <Value>{label}</Value>
    </ResetButton>
  );
};
