import React, { useState } from "react";
import styled from "styled-components";
import { INDEX_SIZES } from "../../../constants/indice";
import { STORY_MARGINS } from "../../../constants/retrospectiva";
import type { FramingTarget } from "../../../hooks/useGestosDaMidia";
import { usePalcoDoIndice } from "../../../hooks/usePalcoDoIndice";
import {
  selectFocusedItem,
  useIndiceStore,
} from "../../../store/useIndiceStore";
import { theme } from "../../../styles/theme";
import { Icone } from "../../atoms";
import { BotaoDoPalco, Palco } from "../Palco";

const { getState } = useIndiceStore;

const FRAMING_TARGET: FramingTarget = {
  getPhoto: () => {
    const item = selectFocusedItem(getState());
    if (!item?.photo) return null;
    return { framing: item.framing, source: item.photo.source };
  },
  setFraming: (framing) => {
    const { focusId, setFraming } = getState();
    if (focusId !== null) setFraming(focusId, framing);
  },
};

const { width, height } = INDEX_SIZES["9:16"];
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

const GuiaStory: React.FC = () => (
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

export const PalcoDoIndice: React.FC = () => {
  const [hasGuide, setHasGuide] = useState(false);
  const { canvasRef, gapRef, focus, format } = usePalcoDoIndice();
  const isBusy = useIndiceStore((state) => state.processing !== null);
  const title = useIndiceStore((state) => state.title);
  const canGuide = format === "9:16" && focus === null;

  return (
    <Palco
      canvasRef={canvasRef}
      gapRef={gapRef}
      target={FRAMING_TARGET}
      isEnabled={Boolean(focus?.photo) && !isBusy}
      size={INDEX_SIZES[format]}
      label={`Prévia do índice: ${title}`}
      overlay={canGuide && hasGuide && <GuiaStory />}
    >
      {canGuide && (
        <BotaoDoPalco
          isSquare
          variant={hasGuide ? "primary" : "secondary"}
          aria-label="Guia Story"
          aria-pressed={hasGuide}
          title="Guia Story"
          disabled={isBusy}
          onClick={() => setHasGuide((current) => !current)}
        >
          <Icone name="retrato" />
        </BotaoDoPalco>
      )}
    </Palco>
  );
};
