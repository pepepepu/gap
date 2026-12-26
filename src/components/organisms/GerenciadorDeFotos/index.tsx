import React, { memo, useLayoutEffect, useRef } from "react";
import styled from "styled-components";
import {
  MAX_PHOTOS,
  type RetrospectivePhoto,
} from "../../../constants/retrospectiva";
import type { useImportacaoDeFotos } from "../../../hooks/useImportacaoDeFotos";
import {
  selectCoverId,
  useRetrospectivaStore,
} from "../../../store/useRetrospectivaStore";
import { Button, Icone, Text } from "../../atoms";

const THUMB_SIZE = 176;

interface GerenciadorDeFotosProps {
  importer: Pick<
    ReturnType<typeof useImportacaoDeFotos>,
    "progress" | "openFilePicker" | "cancelImport"
  >;
}

interface MiniaturaProps {
  photo: RetrospectivePhoto;
  position: number;
  isCover: boolean;
}

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const Toolbar = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const Grid = styled.ul`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(84px, 1fr));
  gap: 8px;
`;

const Item = styled.li`
  position: relative;
  aspect-ratio: 1;
`;

const CoverButton = styled.button<{ $isCover: boolean }>`
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  border: none;
  background-color: ${({ theme }) => theme.colors.stage};
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;

  &::after {
    content: "";
    position: absolute;
    inset: 0;
    border: ${({ theme, $isCover }) =>
      $isCover
        ? `4px solid ${theme.colors.ink}`
        : `1px solid ${theme.colors.muted}`};
  }

  canvas {
    display: block;
    width: 100%;
    height: 100%;
  }
`;

const CoverLabel = styled.span`
  position: absolute;
  left: 0;
  bottom: 0;
  z-index: 1;
  padding: 4px 6px;
  background-color: ${({ theme }) => theme.colors.ink};
  color: ${({ theme }) => theme.colors.surface};
  font-size: 0.7rem;
  font-weight: 600;
`;

const RemoveButton = styled.button`
  position: absolute;
  top: 0;
  right: 0;
  width: 44px;
  height: 44px;
  display: flex;
  align-items: flex-start;
  justify-content: flex-end;
  border: none;
  background: transparent;
  color: ${({ theme }) => theme.colors.surface};
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;

  svg {
    padding: 5px;
    background-color: ${({ theme }) => theme.colors.ink};
  }
`;

const drawThumb = (canvas: HTMLCanvasElement, source: HTMLCanvasElement) => {
  const context = canvas.getContext("2d");
  const side = Math.min(source.width, source.height);
  if (!context || !side) return;

  context.imageSmoothingQuality = "high";
  context.drawImage(
    source,
    (source.width - side) / 2,
    (source.height - side) / 2,
    side,
    side,
    0,
    0,
    THUMB_SIZE,
    THUMB_SIZE,
  );
};

const Miniatura = memo<MiniaturaProps>(({ photo, position, isCover }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const setCover = useRetrospectivaStore((state) => state.setCover);
  const removePhoto = useRetrospectivaStore((state) => state.removePhoto);

  useLayoutEffect(() => {
    if (canvasRef.current) drawThumb(canvasRef.current, photo.source);
  }, [photo.source]);

  return (
    <Item>
      <CoverButton
        type="button"
        $isCover={isCover}
        aria-pressed={isCover}
        aria-label={`Foto ${position}, usar como capa final`}
        title={photo.name}
        onClick={() => setCover(photo.id)}
      >
        <canvas ref={canvasRef} width={THUMB_SIZE} height={THUMB_SIZE} />
        {isCover && <CoverLabel>Capa</CoverLabel>}
      </CoverButton>
      <RemoveButton
        type="button"
        aria-label={`Remover foto ${position}`}
        title="Remover foto"
        onClick={() => removePhoto(photo.id)}
      >
        <Icone name="fechar" size="24px" />
      </RemoveButton>
    </Item>
  );
});

export const GerenciadorDeFotos: React.FC<GerenciadorDeFotosProps> = ({
  importer,
}) => {
  const { progress, openFilePicker, cancelImport } = importer;
  const photos = useRetrospectivaStore((state) => state.photos);
  const coverId = useRetrospectivaStore(selectCoverId);
  const clearPhotos = useRetrospectivaStore((state) => state.clearPhotos);
  const isFull = photos.length >= MAX_PHOTOS;

  const handleClear = () => {
    cancelImport();
    clearPhotos();
  };

  return (
    <Container>
      <Toolbar>
        <Button
          variant="primary"
          style={{ flex: 1 }}
          disabled={progress !== null || isFull}
          onClick={openFilePicker}
        >
          <Icone name="mais" size="1.1rem" />
          {progress
            ? `Lendo ${progress.current} de ${progress.total}`
            : "Adicionar fotos"}
        </Button>
        {photos.length > 0 && (
          <Button onClick={handleClear}>
            <Icone name="remover" size="1.1rem" />
            Limpar
          </Button>
        )}
      </Toolbar>
      <Text size="0.75rem" color="muted" style={{ lineHeight: 1.4 }}>
        {photos.length > 0
          ? `${photos.length} de ${MAX_PHOTOS}. Toque em uma foto para usar como capa final.`
          : `Até ${MAX_PHOTOS} fotos. A última vira a capa final.`}
      </Text>
      {photos.length > 0 && (
        <Grid>
          {photos.map((photo, index) => (
            <Miniatura
              key={photo.id}
              photo={photo}
              position={index + 1}
              isCover={photo.id === coverId}
            />
          ))}
        </Grid>
      )}
    </Container>
  );
};
