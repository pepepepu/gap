import React from "react";
import styled from "styled-components";
import {
  DEFAULT_FRAMING,
  MAX_FRAMING_ZOOM,
  type RetrospectivePhoto,
} from "../../../constants/retrospectiva";
import {
  isDefaultFraming,
  zoomFraming,
} from "../../../render/retrospectiva/enquadramento";
import { useRetrospectivaStore } from "../../../store/useRetrospectivaStore";
import { Button, Icone } from "../../atoms";

const ZOOM_STEP = 0.2;

const Row = styled.div`
  display: grid;
  grid-template-columns: 44px 52px 44px minmax(0, 1fr);
  align-items: center;
`;

const Value = styled.output`
  font-size: 0.8125rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  text-align: center;
`;

const CenterButton = styled(Button)`
  margin-left: 8px;
  padding: 0 6px;
  font-size: 0.75rem;
`;

interface EnquadramentoDaMidiaProps {
  photo: RetrospectivePhoto;
}

export const EnquadramentoDaMidia: React.FC<EnquadramentoDaMidiaProps> = ({
  photo: { id, source, framing },
}) => {
  const setFraming = useRetrospectivaStore((state) => state.setFraming);
  const ratio = useRetrospectivaStore((state) => state.focusRatio);

  const changeZoom = (change: number) => {
    const area = { x: 0, y: 0, width: ratio, height: 1 };
    const center = { x: ratio / 2, y: 0.5 };
    const zoom = Math.round((framing.zoom + change) * 10) / 10;
    setFraming(id, zoomFraming(framing, source, area, center, zoom));
  };

  return (
    <Row role="group" aria-label="Enquadramento">
      <Button
        isSquare
        aria-label="Diminuir zoom"
        title="Diminuir zoom"
        disabled={framing.zoom <= 1}
        onClick={() => changeZoom(-ZOOM_STEP)}
      >
        <Icone name="menos" size="1rem" />
      </Button>
      <Value aria-label="Zoom">
        {framing.zoom.toFixed(1).replace(".", ",")}×
      </Value>
      <Button
        isSquare
        aria-label="Aumentar zoom"
        title="Aumentar zoom"
        disabled={framing.zoom >= MAX_FRAMING_ZOOM}
        onClick={() => changeZoom(ZOOM_STEP)}
      >
        <Icone name="mais" size="1rem" />
      </Button>
      <CenterButton
        disabled={isDefaultFraming(framing)}
        onClick={() => setFraming(id, DEFAULT_FRAMING)}
      >
        Centralizar
      </CenterButton>
    </Row>
  );
};
