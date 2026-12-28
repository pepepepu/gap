import React from "react";
import styled from "styled-components";
import { FORMAT_OPTIONS } from "../../../constants/opcoes";
import {
  selectIsRecording,
  useLacunaStore,
} from "../../../store/useLacunaStore";
import { MAX_RECORDING } from "../../../utils/gravacaoDaCamera";
import { formatTimer } from "../../../utils/tempo";
import { ControlesBloqueaveis } from "../../molecules";

const STRIP_HEIGHT = 34;

const Container = styled.div`
  position: relative;
  flex-shrink: 0;
  width: 100%;
  max-width: calc(384px + 2rem);
  margin: 0 auto;
  padding: 14px max(1rem, env(safe-area-inset-right)) 0
    max(1rem, env(safe-area-inset-left));
`;

const Formats = styled.div<{ $isHidden: boolean }>`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  background-color: ${({ theme }) => theme.colors.stage};
  visibility: ${({ $isHidden }) => ($isHidden ? "hidden" : "visible")};
`;

const FormatButton = styled.button<{ $isActive: boolean }>`
  position: relative;
  height: ${STRIP_HEIGHT}px;
  padding: 0;
  border: none;
  border-radius: 0;
  background: transparent;
  box-shadow: ${({ theme, $isActive }) =>
    $isActive ? `inset 0 -2px ${theme.colors.ink}` : "none"};
  color: ${({ theme, $isActive }) =>
    $isActive ? theme.colors.ink : theme.colors.muted};
  font-size: 0.8125rem;
  font-weight: ${({ $isActive }) => ($isActive ? 700 : 500)};
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;

  &::before {
    content: "";
    position: absolute;
    inset: -5px 0;
  }
`;

const Recording = styled.div`
  position: absolute;
  inset: 14px 1rem 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 8px;
`;

const Timer = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.8125rem;
  line-height: 1;
  font-weight: 700;
  font-variant-numeric: tabular-nums;

  &::before {
    content: "";
    width: 10px;
    height: 10px;
    background-color: ${({ theme }) => theme.colors.red};
  }
`;

const Progress = styled.div`
  height: 8px;
  border: 1px solid ${({ theme }) => theme.colors.ink};
  background-color: ${({ theme }) => theme.colors.surface};
`;

const Fill = styled.div`
  height: 100%;
  background-color: ${({ theme }) => theme.colors.red};
  transform-origin: left;
`;

export const SeletorDeCaptura: React.FC = () => {
  const isRecording = useLacunaStore(selectIsRecording);
  const format = useLacunaStore((state) => state.format);
  const setFormat = useLacunaStore((state) => state.setFormat);
  const time = useLacunaStore((state) => state.recordingTime);
  const progress = Math.min(1, time / MAX_RECORDING);

  return (
    <Container>
      <ControlesBloqueaveis disabled={isRecording}>
        <Formats role="group" aria-label="Formato" $isHidden={isRecording}>
          {FORMAT_OPTIONS.map(({ label, value }) => (
            <FormatButton
              key={value}
              type="button"
              $isActive={value === format}
              aria-pressed={value === format}
              onClick={() => setFormat(value)}
            >
              {label}
            </FormatButton>
          ))}
        </Formats>
      </ControlesBloqueaveis>
      {isRecording && (
        <Recording>
          <Timer role="timer" aria-label="Tempo de gravação">
            {formatTimer(time)} / {formatTimer(MAX_RECORDING)}
          </Timer>
          <Progress
            role="progressbar"
            aria-label="Progresso da gravação"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
          >
            <Fill style={{ transform: `scaleX(${progress})` }} />
          </Progress>
        </Recording>
      )}
    </Container>
  );
};
