import React from "react";
import {
  MAX_CLIP_LENGTH,
  MIN_CLIP_LENGTH,
  TRIM_STEP,
} from "../../../constants/clipe";
import { selectClip, useLacunaStore } from "../../../store/useLacunaStore";
import { formatSeconds } from "../../../utils/tempo";
import { Text } from "../../atoms";
import { Slider } from "../../molecules";

const format = (seconds: number) => formatSeconds(seconds * 1000);

export const ControleTrecho: React.FC = () => {
  const clip = useLacunaStore(selectClip);
  const setTrim = useLacunaStore((state) => state.setTrim);
  if (!clip) return null;

  const { duration, start, length } = clip;
  const lastStart = duration - length;

  return (
    <>
      {lastStart >= TRIM_STEP && (
        <Slider
          label="Início"
          value={start}
          displayValue={format(start)}
          min={0}
          max={lastStart}
          step={TRIM_STEP}
          onChange={(value) => setTrim({ start: value, length })}
        />
      )}
      {duration > MIN_CLIP_LENGTH && (
        <Slider
          label="Duração"
          value={length}
          displayValue={format(length)}
          min={MIN_CLIP_LENGTH}
          max={Math.min(MAX_CLIP_LENGTH, duration)}
          step={TRIM_STEP}
          onChange={(value) => setTrim({ start, length: value })}
        />
      )}
      <Text size="0.75rem" color="muted" style={{ lineHeight: 1.4 }}>
        De {format(start)} a {format(start + length)}, em um vídeo de{" "}
        {format(duration)}. Sem som.
      </Text>
    </>
  );
};
