import React, { useMemo, useState } from "react";
import styled from "styled-components";
import {
  createPhotoSwatches,
  CURATED_SWATCHES,
} from "../../../constants/cores";
import { useControlesLive } from "../../../hooks/useControlesLive";
import { useLacunaStore } from "../../../store/useLacunaStore";
import {
  onMobile,
  segmentedOption,
  segmentedTrack,
} from "../../../styles/mobile";
import { Button, Icone } from "../../atoms";
import { SeletorDeCor } from "../../molecules";

type ColorTarget = "background" | "text";

const TARGETS: { id: ColorTarget; label: string; name: string }[] = [
  { id: "background", label: "Fundo", name: "Cor do fundo" },
  { id: "text", label: "Texto", name: "Cor do texto" },
];

const Targets = styled.div`
  display: contents;
  ${segmentedTrack}

  ${onMobile} {
    flex: 1 0 auto;
  }
`;

const TargetButton = styled(Button)<{ $isActive: boolean }>`
  flex: 1 0 auto;
  gap: 6px;
  padding: 0 6px;
  font-size: 0.8rem;

  &&,
  &&:hover {
    background-color: ${({ theme, $isActive }) =>
      $isActive ? theme.colors.ink : theme.colors.surface};
    color: ${({ theme, $isActive }) =>
      $isActive ? theme.colors.surface : theme.colors.ink};
    border-color: ${({ theme, $isActive }) =>
      $isActive ? theme.colors.ink : theme.colors.muted};
  }

  ${segmentedOption}

  ${onMobile} {
    && {
      flex: 1 0 auto;
      padding: 0 8px;
    }
  }
`;

const ColorDot = styled.span<{ $color: string; $isActive: boolean }>`
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  background-color: ${({ $color }) => $color};
  border: 1px solid
    ${({ theme, $isActive }) =>
      $isActive ? theme.colors.surface : theme.colors.muted};
`;

export const ControleCores: React.FC = () => {
  const [target, setTarget] = useState<ColorTarget>("background");
  const bgColor = useLacunaStore((state) => state.bgColor);
  const textColor = useLacunaStore((state) => state.textColor);
  const setBgColor = useLacunaStore((state) => state.setBgColor);
  const setTextColor = useLacunaStore((state) => state.setTextColor);
  const invertColors = useLacunaStore((state) => state.invertColors);
  const { isShowing: isLive, readColors } = useControlesLive();
  const photoColors = useLacunaStore((state) =>
    isLive ? state.liveColors : state.photoColors,
  );

  const groups = useMemo(
    () => [createPhotoSwatches(photoColors), CURATED_SWATCHES],
    [photoColors],
  );
  const isBackground = target === "background";
  const values = { background: bgColor, text: textColor };

  return (
    <SeletorDeCor
      label={isBackground ? TARGETS[0].name : TARGETS[1].name}
      value={values[target]}
      onChange={isBackground ? setBgColor : setTextColor}
      groups={groups}
      action={
        isLive && (
          <Button onClick={readColors} style={{ alignSelf: "flex-start" }}>
            <Icone name="lerCores" size="1.1rem" />
            Ler cores
          </Button>
        )
      }
    >
      <Targets>
        {TARGETS.map(({ id, label, name }) => (
          <TargetButton
            key={id}
            $isActive={target === id}
            aria-pressed={target === id}
            aria-label={`${name}, ${values[id]}`}
            onClick={() => setTarget(id)}
          >
            <ColorDot $color={values[id]} $isActive={target === id} />
            {label}
          </TargetButton>
        ))}
      </Targets>
      <Button
        isSquare
        isQuietOnMobile
        aria-label="Inverter cores do fundo e do texto"
        title="Inverter cores"
        onClick={invertColors}
      >
        <Icone name="inverter" />
      </Button>
    </SeletorDeCor>
  );
};
