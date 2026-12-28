import React from "react";
import styled, { css } from "styled-components";
import { CAPTURE_OPTIONS } from "../../../constants/opcoes";
import { useCaptura } from "../../../hooks/useCaptura";
import { Button, Carregando, Icone } from "../../atoms";
import { ControlesBloqueaveis } from "../../molecules";

type ShutterState = "foto" | "video" | "gravando" | "ocupado";

const SHUTTER_SIZE = 60;
const CONTROL_SIZE = 38;
const TRACK_PADDING = 2;

const Bar = styled.div`
  flex-shrink: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  width: 100%;
  max-width: calc(384px + 2rem);
  margin: 0 auto;
  padding: 18px max(1rem, env(safe-area-inset-right))
    calc(16px + env(safe-area-inset-bottom))
    max(1rem, env(safe-area-inset-left));
`;

const OpenButton = styled(Button)`
  grid-column: 1 / -1;
  height: ${SHUTTER_SIZE}px;
  font-size: 1rem;
`;

const KindSwitch = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  width: ${CONTROL_SIZE * 2}px;
  height: ${CONTROL_SIZE}px;
  padding: ${TRACK_PADDING}px;
  background-color: ${({ theme }) => theme.colors.stage};
`;

const lightButton = css`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: none;
  border-radius: 0;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;

  &::before {
    content: "";
    position: absolute;
    inset: -6px;
  }

  &:focus-visible {
    z-index: 1;
  }
`;

const KindButton = styled.button<{ $isActive: boolean }>`
  ${lightButton}
  background-color: ${({ theme, $isActive }) =>
    $isActive ? theme.colors.surface : "transparent"};
  box-shadow: ${({ theme, $isActive }) =>
    $isActive ? `inset 0 0 0 1px ${theme.colors.border}` : "none"};
  color: ${({ theme, $isActive }) =>
    $isActive ? theme.colors.ink : theme.colors.muted};

  &::before {
    inset: -6px 0 -6px -10px;
  }

  &:last-child::before {
    inset: -6px -10px -6px 0;
  }
`;

const Shutter = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: ${SHUTTER_SIZE}px;
  height: ${SHUTTER_SIZE}px;
  padding: 4px;
  border: 1.5px solid ${({ theme }) => theme.colors.ink};
  border-radius: 0;
  background-color: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.ink};
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;

  &:active:not(:disabled) > span {
    opacity: 0.75;
  }

  &:disabled {
    cursor: progress;
  }
`;

const Core = styled.span<{ $isRecording: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: ${({ $isRecording }) => ($isRecording ? "24px" : "100%")};
  height: ${({ $isRecording }) => ($isRecording ? "24px" : "100%")};
  background-color: ${({ theme }) => theme.colors.red};
`;

const Dot = styled.span`
  width: 10px;
  height: 10px;
  background-color: ${({ theme }) => theme.colors.surface};
`;

const SwitchCamera = styled(ControlesBloqueaveis)`
  justify-self: end;
`;

const SwitchButton = styled.button`
  ${lightButton}
  width: ${CONTROL_SIZE}px;
  height: ${CONTROL_SIZE}px;
  background-color: ${({ theme }) => theme.colors.stage};
  color: ${({ theme }) => theme.colors.ink};
`;

const SHUTTER_LABELS: Record<Exclude<ShutterState, "ocupado">, string> = {
  foto: "Tirar foto",
  video: "Gravar vídeo",
  gravando: "Parar gravação",
};

export const BarraDeCaptura: React.FC = () => {
  const {
    liveMode,
    captureKind,
    canSwitchCamera,
    startLive,
    switchCamera,
    capture,
    selectKind,
    startRecording,
    stopRecording,
  } = useCaptura();

  if (liveMode === "off") {
    return (
      <Bar role="group" aria-label="Captura">
        <OpenButton variant="primary" onClick={startLive}>
          <Icone name="capturar" />
          Abrir câmera
        </OpenButton>
      </Bar>
    );
  }

  const isRecording = liveMode === "recording";
  const isIdle = liveMode === "live";
  const state = isRecording ? "gravando" : isIdle ? captureKind : "ocupado";
  const label =
    liveMode === "opening"
      ? "Abrindo câmera"
      : state === "ocupado"
        ? "Finalizando vídeo"
        : SHUTTER_LABELS[state];
  const actions: Partial<Record<ShutterState, () => void>> = {
    foto: capture,
    video: startRecording,
    gravando: stopRecording,
  };

  return (
    <Bar role="group" aria-label="Captura">
      <ControlesBloqueaveis disabled={!isIdle && liveMode !== "opening"}>
        <KindSwitch role="group" aria-label="Tipo de captura">
          {CAPTURE_OPTIONS.map(({ label: name, value, icon }) => (
            <KindButton
              key={value}
              type="button"
              $isActive={value === captureKind}
              aria-label={name}
              aria-pressed={value === captureKind}
              title={name}
              onClick={() => selectKind(value)}
            >
              <Icone name={icon} size="1.25rem" />
            </KindButton>
          ))}
        </KindSwitch>
      </ControlesBloqueaveis>
      <Shutter
        type="button"
        aria-label={label}
        title={label}
        aria-busy={state === "ocupado"}
        disabled={state === "ocupado"}
        onClick={actions[state]}
      >
        {state === "ocupado" ? (
          <Carregando />
        ) : (
          <Core $isRecording={isRecording}>{state === "video" && <Dot />}</Core>
        )}
      </Shutter>
      {canSwitchCamera && (
        <SwitchCamera disabled={!isIdle}>
          <SwitchButton
            type="button"
            aria-label="Virar câmera"
            title="Virar câmera"
            onClick={switchCamera}
          >
            <Icone name="trocarCamera" size="1.25rem" />
          </SwitchButton>
        </SwitchCamera>
      )}
    </Bar>
  );
};
