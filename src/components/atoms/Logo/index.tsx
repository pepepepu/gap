import React from "react";
import { useTheme } from "styled-components";
import type { Mode } from "../../../constants/modos";
import {
  BRACKET_OUTLINES,
  DELIMITER_OUTLINES,
  LETTER_OUTLINES,
} from "./contornos";

interface LogoProps {
  width: string;
  mode?: Mode;
}

const Logo: React.FC<LogoProps> = ({ width, mode }) => {
  const { colors } = useTheme();
  const delimiters = mode ? DELIMITER_OUTLINES[mode.id] : BRACKET_OUTLINES;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 376 143"
      width={width}
      role="img"
      aria-label="gap[]"
      style={{ display: "block", flexShrink: 0 }}
    >
      {[...LETTER_OUTLINES, ...delimiters].map((path) => (
        <path key={path} d={path} fill={colors.ink} />
      ))}
      <rect
        x="205"
        y="39.25"
        width="44"
        height="44"
        fill={mode?.color ?? colors.cyan}
      />
    </svg>
  );
};

export default Logo;
