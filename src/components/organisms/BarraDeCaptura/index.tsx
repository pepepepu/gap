import React from "react";
import styled from "styled-components";
import { useCaptura } from "../../../hooks/useCaptura";
import { Button, Carregando, Icone } from "../../atoms";

const Bar = styled.div`
  flex-shrink: 0;
  display: flex;
  justify-content: center;
  gap: 8px;
  padding: 12px max(1rem, env(safe-area-inset-right))
    calc(16px + env(safe-area-inset-bottom))
    max(1rem, env(safe-area-inset-left));
`;

const MainButton = styled(Button)`
  flex: 1;
  max-width: 320px;
  height: 56px;
  font-size: 1rem;
`;

const RecordButton = styled(MainButton)`
  && {
    background-color: ${({ theme }) => theme.colors.red};
    border-color: ${({ theme }) => theme.colors.ink};
    color: ${({ theme }) => theme.colors.ink};
  }
`;

const SwitchButton = styled(Button)`
  width: 56px;
  height: 56px;
`;

export const BarraDeCaptura: React.FC = () => {
  const {
    liveMode,
    captureKind,
    canSwitchCamera,
    startLive,
    switchCamera,
    capture,
    startRecording,
    stopRecording,
  } = useCaptura();

  return (
    <Bar role="group" aria-label="Captura">
      {liveMode === "off" && (
        <MainButton variant="primary" onClick={startLive}>
          <Icone name="capturar" />
          Abrir câmera
        </MainButton>
      )}
      {liveMode === "opening" && (
        <MainButton variant="primary" disabled aria-busy>
          <Carregando />
          Abrindo câmera
        </MainButton>
      )}
      {liveMode === "live" && (
        <>
          {canSwitchCamera && (
            <SwitchButton
              isSquare
              aria-label="Trocar câmera"
              title="Trocar câmera"
              onClick={switchCamera}
            >
              <Icone name="trocarCamera" size="1.5rem" />
            </SwitchButton>
          )}
          {captureKind === "video" ? (
            <RecordButton onClick={startRecording}>
              <Icone name="gravar" />
              Gravar
            </RecordButton>
          ) : (
            <MainButton variant="primary" onClick={capture}>
              <Icone name="capturar" />
              Capturar
            </MainButton>
          )}
        </>
      )}
      {liveMode === "recording" && (
        <MainButton variant="primary" onClick={stopRecording}>
          <Icone name="parar" />
          Parar
        </MainButton>
      )}
      {(liveMode === "stopping" || liveMode === "preparing") && (
        <MainButton variant="primary" disabled aria-busy>
          <Carregando />
          Finalizando
        </MainButton>
      )}
    </Bar>
  );
};
