import React from "react";
import styled from "styled-components";
import { CAPTURE_OPTIONS } from "../../../constants/opcoes";
import { useCaptura } from "../../../hooks/useCaptura";
import { Button, Carregando, Icone } from "../../atoms";
import { ControlesBloqueaveis } from "../../molecules";

type ShutterState = "foto" | "video" | "gravando" | "ocupado";

const SHUTTER_SIZE = 60;

const Bar = styled.div`
  flex-shrink: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  width: 100%;
  max-width: calc(384px + 2rem);
  margin: 0 auto;
  padding: 12px max(1rem, env(safe-area-inset-right))
    calc(16px + env(safe-area-inset-bottom))
    max(1rem, env(safe-area-inset-left));

  @media (min-width: 1001px) {
    max-width: 640px;
  }
`;

const OpenButton = styled(Button)`
  grid-column: 1 / -1;
  height: ${SHUTTER_SIZE}px;
  font-size: 1rem;
`;

const KindSwitch = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  max-width: 112px;
  border: 1px solid ${({ theme }) => theme.colors.ink};
`;

const KindButton = styled.button<{ $isActive: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  min-width: 0;
  height: 46px;
  padding: 0;
  border: none;
  border-radius: 0;
  background-color: ${({ theme, $isActive }) =>
    $isActive ? theme.colors.ink : theme.colors.surface};
  color: ${({ theme, $isActive }) =>
    $isActive ? theme.colors.surface : theme.colors.ink};
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;

  &:focus-visible {
    z-index: 1;
  }
`;

const Shutter = styled.button<{ $state: ShutterState }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: ${SHUTTER_SIZE}px;
  height: ${SHUTTER_SIZE}px;
  padding: 0;
  border: 3px solid ${({ theme }) => theme.colors.ink};
  border-radius: 0;
  background-color: ${({ theme, $state }) =>
    $state === "gravando"
      ? theme.colors.ink
      : $state === "ocupado"
        ? theme.colors.stage
        : theme.colors.red};
  box-shadow: inset 0 0 0 3px
    ${({ theme, $state }) =>
      $state === "gravando" ? theme.colors.ink : theme.colors.background};
  color: ${({ theme }) => theme.colors.ink};
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;

  &:active:not(:disabled) {
    border-color: ${({ theme }) => theme.colors.red};
  }

  &:disabled {
    cursor: progress;
  }
`;

const Core = styled.span<{ $isRecording: boolean }>`
  width: ${({ $isRecording }) => ($isRecording ? 24 : 16)}px;
  height: ${({ $isRecording }) => ($isRecording ? 24 : 16)}px;
  background-color: ${({ theme, $isRecording }) =>
    $isRecording ? theme.colors.red : theme.colors.ink};
`;

const SwitchCamera = styled(ControlesBloqueaveis)`
  justify-self: end;
`;

const SwitchButton = styled(Button)`
  width: 48px;
  height: 48px;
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
              <Icone name={icon} size="1.5rem" />
            </KindButton>
          ))}
        </KindSwitch>
      </ControlesBloqueaveis>
      <Shutter
        type="button"
        $state={state}
        aria-label={label}
        title={label}
        aria-busy={state === "ocupado"}
        disabled={state === "ocupado"}
        onClick={actions[state]}
      >
        {state === "ocupado" && <Carregando />}
        {(state === "video" || isRecording) && (
          <Core $isRecording={isRecording} />
        )}
      </Shutter>
      {canSwitchCamera && (
        <SwitchCamera disabled={!isIdle}>
          <SwitchButton
            isSquare
            aria-label="Virar câmera"
            title="Virar câmera"
            onClick={switchCamera}
          >
            <Icone name="trocarCamera" size="1.5rem" />
          </SwitchButton>
        </SwitchCamera>
      )}
    </Bar>
  );
};
