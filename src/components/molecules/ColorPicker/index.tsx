import React from "react";
import styled from "styled-components";
import { Box, Text } from "../../atoms";

interface ColorPickerProps {
  bgColor: string;
  setBgColor: (color: string) => void;
  text: string;
}

const ColorPickerInput = styled.input`
  appearance: none;
  width: 100%;
  height: 44px;
  border: 1px solid ${({ theme }) => theme.colors.muted};
  border-radius: 0;
  cursor: pointer;
  background-color: transparent;
  padding: 0;

  &::-webkit-color-swatch-wrapper {
    padding: 0;
  }

  &::-webkit-color-swatch {
    border: none;
    border-radius: 0;
  }

  &::-moz-color-swatch {
    border: none;
    border-radius: 0;
  }
`;

const ColorPicker: React.FC<ColorPickerProps> = ({
  bgColor,
  setBgColor,
  text,
}) => {
  return (
    <Box flexDirection="column" gap="10px" display="flex" width="100%">
      <Text size="0.85rem" weight="600">
        {text}
      </Text>
      <ColorPickerInput
        type="color"
        aria-label={text}
        value={bgColor}
        onChange={(e) => setBgColor(e.target.value)}
      />
    </Box>
  );
};

export default ColorPicker;
