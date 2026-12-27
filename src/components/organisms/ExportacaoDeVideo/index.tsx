import React, { useCallback, useEffect, useRef } from "react";
import styled from "styled-components";
import { useExportacaoDeVideo } from "../../../hooks/useExportacaoDeVideo";
import { useTemporada } from "../../../hooks/useTemporada";
import { isInstagram } from "../../../utils/navegador";
import { formatSeconds } from "../../../utils/tempo";
import { Button, Carregando, Icone, Text } from "../../atoms";

interface ExportacaoDeVideoProps {
  onClose: () => void;
}

const Dialog = styled.dialog`
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(360px, calc(100vw - 2rem));
  max-height: calc(100dvh - 2rem);
  border: 1px solid ${({ theme }) => theme.colors.ink};
  padding: 16px;
  overflow-y: auto;
  background-color: ${({ theme }) => theme.colors.background};
  color: ${({ theme }) => theme.colors.ink};

  &[open] {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  &::backdrop {
    background-color: rgba(20, 20, 22, 0.94);
  }
`;

const Title = styled.h2`
  font-size: 1rem;
  font-weight: 700;
`;

const Heading = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 26px;
`;

const Media = styled.div`
  display: flex;
  justify-content: center;
  height: min(42dvh, 420px);
  background-color: ${({ theme }) => theme.colors.stage};

  canvas,
  video {
    display: block;
    height: 100%;
    max-width: 100%;
    aspect-ratio: 9 / 16;
  }
`;

const Track = styled.div`
  height: 12px;
  border: 1px solid ${({ theme }) => theme.colors.ink};
  background-color: ${({ theme }) => theme.colors.surface};
`;

const Fill = styled.div`
  width: 100%;
  height: 100%;
  background-color: ${({ theme }) => theme.colors.ink};
  transform-origin: left;
`;

const Status = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.8125rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
`;

const Actions = styled.div`
  display: flex;
  gap: 8px;

  & > button {
    flex: 1 1 0;
    padding: 0 8px;
  }
`;

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const ExportacaoDeVideo: React.FC<ExportacaoDeVideoProps> = ({
  onClose,
}) => {
  const season = useTemporada();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const {
    canvasRef,
    duration,
    elapsed,
    video,
    canShare,
    hasFastCuts,
    download,
    share,
  } = useExportacaoDeVideo(onClose);
  const progress = Math.min(1, elapsed / duration);
  const percentage = Math.round(progress * 100);
  const isStill = prefersReducedMotion();

  const videoUrl = video?.url;
  const attachVideo = useCallback(
    (player: HTMLVideoElement) => {
      if (videoUrl) player.src = videoUrl;
      return () => {
        player.pause();
        player.removeAttribute("src");
        player.load();
      };
    },
    [videoUrl],
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <Dialog
      ref={dialogRef}
      aria-labelledby="titulo-exportacao"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <Heading>
        <Title id="titulo-exportacao" aria-live="polite">
          {video ? "Vídeo pronto" : "Gravando vídeo"}
        </Title>
        {!video && <Carregando label="Gravando vídeo" />}
      </Heading>
      <Media>
        {video ? (
          <video
            ref={attachVideo}
            aria-label={season.videoLabel}
            muted
            loop
            playsInline
            autoPlay={!isStill}
            controls={isStill}
          />
        ) : (
          <canvas ref={canvasRef} aria-hidden="true" />
        )}
      </Media>
      {video ? (
        <Status>
          <span>{formatSeconds(duration)}</span>
          <span>{video.file.name}</span>
        </Status>
      ) : (
        <>
          <Track
            role="progressbar"
            aria-label="Progresso da gravação"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percentage}
          >
            <Fill style={{ transform: `scaleX(${progress})` }} />
          </Track>
          <Status>
            <span>{percentage}%</span>
            <span>
              {formatSeconds(elapsed)} de {formatSeconds(duration)}
            </span>
          </Status>
        </>
      )}
      {video && isInstagram() && (
        <Text size="0.75rem" style={{ lineHeight: 1.4 }}>
          Se o vídeo não salvar, abra o gap[] no Safari ou no Chrome e grave de
          novo.
        </Text>
      )}
      {hasFastCuts && (
        <Text size="0.75rem" color="muted" style={{ lineHeight: 1.4 }}>
          Contém cortes rápidos, que podem incomodar pessoas sensíveis a luzes
          piscantes.
        </Text>
      )}
      {video ? (
        <Actions>
          <Button onClick={onClose}>Fechar</Button>
          {canShare ? (
            <>
              <Button isSquare aria-label="Baixar" onClick={download}>
                <Icone name="baixar" size="1.1rem" />
              </Button>
              <Button variant="primary" onClick={() => void share()}>
                <Icone name="exportar" size="1.1rem" />
                Salvar
              </Button>
            </>
          ) : (
            <Button variant="primary" onClick={download}>
              <Icone name="baixar" size="1.1rem" />
              Baixar
            </Button>
          )}
        </Actions>
      ) : (
        <Button fullWidth onClick={onClose}>
          <Icone name="fechar" size="1.1rem" />
          Cancelar
        </Button>
      )}
    </Dialog>
  );
};
