import React from "react";
import styled from "styled-components";
import { onMobile } from "../../../styles/mobile";
import { Button, Icone } from "../../atoms";

interface BotaoDeReproducaoProps {
  isPlaying: boolean;
  isDisabled: boolean;
  onToggle: () => void;
}

const PlaybackButton = styled(Button)`
  position: absolute;
  right: 16px;
  bottom: 48px;

  ${onMobile} {
    right: 8px;
    bottom: 8px;
  }
`;

export const BotaoDeReproducao: React.FC<BotaoDeReproducaoProps> = ({
  isPlaying,
  isDisabled,
  onToggle,
}) => {
  const label = isPlaying ? "Pausar" : "Reproduzir";

  return (
    <PlaybackButton
      isSquare
      aria-label={label}
      title={label}
      disabled={isDisabled}
      onClick={onToggle}
    >
      <Icone name={isPlaying ? "pausar" : "reproduzir"} />
    </PlaybackButton>
  );
};
