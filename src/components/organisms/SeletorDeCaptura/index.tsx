import React from "react";
import styled from "styled-components";
import { CAPTURE_OPTIONS } from "../../../constants/opcoes";
import { onMobile } from "../../../styles/mobile";
import {
  selectIsRecording,
  useLacunaStore,
  type CaptureKind,
} from "../../../store/useLacunaStore";
import { UNSUPPORTED_VIDEO_NOTICE } from "../../../utils/gravacao";
import {
  canRecordStream,
  MAX_RECORDING,
} from "../../../utils/gravacaoDaCamera";
import { formatTimer } from "../../../utils/tempo";
import { ControlesBloqueaveis, SelectionGroup } from "../../molecules";
import { ControleFormato } from "../Controles";

const Container = styled.div`
  position: relative;
  flex-shrink: 0;
  width: 100%;
  max-width: calc(384px + 2rem);
  margin: 0 auto;
  padding: 12px max(1rem, env(safe-area-inset-right)) 0
    max(1rem, env(safe-area-inset-left));

  @media (min-width: 1001px) {
    max-width: 640px;
  }
`;

const Options = styled.div<{ $isHidden: boolean }>`
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  align-items: end;
  gap: 8px;
  visibility: ${({ $isHidden }) => ($isHidden ? "hidden" : "visible")};

  ${onMobile} {
    svg {
      display: none;
    }
  }
`;

const Recording = styled.div`
  position: absolute;
  inset: 12px 1rem 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 8px;
`;

const Timer = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 1rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;

  &::before {
    content: "";
    width: 12px;
    height: 12px;
    background-color: ${({ theme }) => theme.colors.red};
  }
`;

const Progress = styled.div`
  height: 12px;
  border: 1px solid ${({ theme }) => theme.colors.ink};
  background-color: ${({ theme }) => theme.colors.surface};
`;

const Fill = styled.div`
  height: 100%;
  background-color: ${({ theme }) => theme.colors.red};
  transform-origin: left;
`;

export const SeletorDeCaptura: React.FC = () => {
  const captureKind = useLacunaStore((state) => state.captureKind);
  const isRecording = useLacunaStore(selectIsRecording);
  const time = useLacunaStore((state) => state.recordingTime);
  const progress = Math.min(1, time / MAX_RECORDING);

  const selectKind = (kind: CaptureKind) => {
    const { setCaptureKind, setNotice } = useLacunaStore.getState();
    if (kind === "video" && !canRecordStream()) {
      setNotice(UNSUPPORTED_VIDEO_NOTICE);
      return;
    }
    setCaptureKind(kind);
  };

  return (
    <Container>
      <ControlesBloqueaveis disabled={isRecording}>
        <Options $isHidden={isRecording}>
          <SelectionGroup
            label="Captura"
            value={captureKind}
            onChange={selectKind}
            options={CAPTURE_OPTIONS}
            optionMinWidth={44}
            hideTitleOnMobile
          />
          <ControleFormato
            label="Formato"
            hideTitleOnMobile
            optionMinWidth={44}
          />
        </Options>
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
