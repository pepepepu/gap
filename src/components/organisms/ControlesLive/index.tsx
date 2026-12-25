import React from "react";
import styled from "styled-components";
import { useControlesLive } from "../../../hooks/useControlesLive";
import { getGeometry } from "../../../render/geometria";
import { useLacunaStore } from "../../../store/useLacunaStore";
import { onMobile } from "../../../styles/mobile";
import { Button, Carregando, Icone } from "../../atoms";

interface BotaoLiveProps {
  isCompact?: boolean;
}

const LiveButton = styled(Button)<{ $isActive: boolean }>`
  &&,
  &&:hover:not(:disabled) {
    ${({ theme, $isActive }) =>
      $isActive &&
      `
        background-color: ${theme.colors.ink};
        border-color: ${theme.colors.ink};
        color: ${theme.colors.surface};
      `}
  }
`;

const Bar = styled.div`
  display: flex;
  gap: 8px;

  ${onMobile} {
    flex-shrink: 0;
    gap: 4px;
    padding: 0 max(1rem, env(safe-area-inset-right)) 8px
      max(1rem, env(safe-area-inset-left));
    background-color: ${({ theme }) => theme.colors.stage};
  }
`;

const BarButton = styled(LiveButton)`
  flex: 1 1 0;
  gap: 6px;
  padding: 0 4px;
  font-size: 0.75rem;
`;

const Badge = styled.div`
  position: absolute;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 24px;
  padding: 0 8px;
  background-color: ${({ theme }) => theme.colors.ink};
  color: ${({ theme }) => theme.colors.surface};
  font-family: ${({ theme }) => theme.fonts.body};
  font-size: 0.7rem;
  font-weight: 600;
  pointer-events: none;
`;

const BadgeDot = styled.span<{ $isPaused: boolean }>`
  width: 8px;
  height: 8px;
  background-color: ${({ theme, $isPaused }) =>
    $isPaused ? theme.colors.yellow : theme.colors.red};
`;

export const BotaoLive: React.FC<BotaoLiveProps> = ({ isCompact = false }) => {
  const { isActive, isOpening, toggleLive } = useControlesLive();
  const label = isActive ? "Sair do modo live" : "Usar a câmera ao vivo";

  return (
    <LiveButton
      $isActive={isActive}
      isSquare={isCompact}
      isQuietOnMobile
      aria-label={label}
      aria-pressed={isActive}
      aria-busy={isOpening}
      title={label}
      onClick={toggleLive}
    >
      {isOpening ? <Carregando /> : <Icone name="live" />}
      {!isCompact && "Live"}
    </LiveButton>
  );
};

export const ControlesLive: React.FC = () => {
  const {
    isShowing,
    isPaused,
    canSwitchCamera,
    switchCamera,
    togglePause,
    stopLive,
  } = useControlesLive();
  if (!isShowing) return null;

  return (
    <Bar role="group" aria-label="Controles da câmera">
      {canSwitchCamera && (
        <BarButton
          $isActive={false}
          aria-label="Trocar câmera"
          onClick={switchCamera}
        >
          <Icone name="trocarCamera" size="1.1rem" />
          Trocar
        </BarButton>
      )}
      <BarButton $isActive={isPaused} onClick={togglePause}>
        <Icone name={isPaused ? "retomar" : "pausar"} size="1.1rem" />
        {isPaused ? "Retomar" : "Pausar"}
      </BarButton>
      <BarButton
        $isActive={false}
        aria-label="Sair do modo live"
        onClick={stopLive}
      >
        <Icone name="fechar" size="1rem" />
        Sair
      </BarButton>
    </Bar>
  );
};

export const SeloLive: React.FC = () => {
  const { isShowing, isPaused } = useControlesLive();
  const format = useLacunaStore((state) => state.format);
  const orientation = useLacunaStore((state) => state.orientation);
  const order = useLacunaStore((state) => state.order);
  if (!isShowing) return null;

  const { width, height, image } = getGeometry(format, orientation, order);

  return (
    <Badge
      role="status"
      style={{
        left: `${(image.x / width) * 100}%`,
        top: `${(image.y / height) * 100}%`,
      }}
    >
      <BadgeDot $isPaused={isPaused} aria-hidden="true" />
      {isPaused ? "PAUSADO" : "LIVE"}
    </Badge>
  );
};
