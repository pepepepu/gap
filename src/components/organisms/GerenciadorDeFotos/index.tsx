import React, { memo, useEffect, useMemo, useRef } from "react";
import styled from "styled-components";
import { getDayLabel } from "../../../constants/calendario";
import {
  getCalendarNotice,
  getItemLimit,
  getMediaHint,
} from "../../../utils/lote";
import { createPhotoSwatches } from "../../../constants/cores";
import { SYMBOL_COLORS } from "../../../constants/opcoesRetrospectiva";
import { type RetrospectivePhoto } from "../../../constants/retrospectiva";
import {
  selectCoverId,
  useRetrospectivaStore,
} from "../../../store/useRetrospectivaStore";
import { getReadableColor } from "../../../utils/cor";
import { extractColors } from "../../../utils/paleta";
import { Button, Icone, MiniaturaDeFoto, Text } from "../../atoms";
import { FaixaDeCores } from "../../molecules";
import { ControleDoDia } from "../ControleDoCalendario";
import { EnquadramentoDaMidia } from "../EnquadramentoDaMidia";
import { TrechoDoVideo } from "../TrechoDoVideo";

const THUMB_SIZE = 176;

interface GerenciadorDeFotosProps {
  openFilePicker: () => void;
}

interface MiniaturaProps {
  photo: RetrospectivePhoto;
  position: number;
  isCover: boolean;
  hasDay: boolean;
  onOpen: (id: number) => void;
}

interface OpcoesDaFotoProps {
  photo: RetrospectivePhoto;
  position: number;
  isCover: boolean;
  onClose: () => void;
}

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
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

const OpenButton = styled.button<{ $isCover: boolean }>`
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

const DayLabel = styled(CoverLabel)`
  background-color: ${({ theme }) => theme.colors.background};
  color: ${({ theme }) => theme.colors.ink};
`;

const VideoLabel = styled.span`
  position: absolute;
  top: 0;
  left: 0;
  z-index: 1;
  display: flex;
  padding: 4px;
  background-color: ${({ theme }) => theme.colors.ink};
  color: ${({ theme }) => theme.colors.surface};
`;

const ColorLabel = styled.span<{ $color: string }>`
  position: absolute;
  top: 0;
  right: 0;
  z-index: 1;
  display: flex;
  padding: 4px;
  background-color: ${({ $color }) => $color};
  color: ${({ $color }) => getReadableColor($color)};
  outline: 1px solid ${({ theme }) => theme.colors.ink};
`;

const ActionButton = styled(Button)`
  flex: 1 1 0;
  gap: 6px;
  padding: 0 6px;
  font-size: 0.75rem;
`;

const RestoreButton = styled.button`
  position: relative;
  height: 28px;
  padding: 0;
  border: none;
  background: transparent;
  color: ${({ theme }) => theme.colors.ink};
  font-size: 0.75rem;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;

  &::before {
    content: "";
    position: absolute;
    inset: -10px 0 -6px -12px;
  }

  &:disabled {
    visibility: hidden;
  }
`;

const getKind = ({ frames }: RetrospectivePhoto) => (frames ? "Vídeo" : "Foto");

const getDayName = ({ day }: RetrospectivePhoto) =>
  day === null ? "Sem dia" : `Dia ${getDayLabel(day)}`;

const getTarget = (photo: RetrospectivePhoto, position: number) =>
  `${photo.frames ? "do vídeo" : "da foto"} ${position}`;

const Miniatura = memo<MiniaturaProps>(
  ({ photo, position, isCover, hasDay, onOpen }) => (
    <Item>
      <OpenButton
        type="button"
        $isCover={isCover}
        aria-label={`Opções ${getTarget(photo, position)}${hasDay ? `, ${getDayName(photo)}` : ""}${isCover ? ", capa final" : ""}`}
        title={photo.name}
        onClick={() => onOpen(photo.id)}
      >
        <MiniaturaDeFoto
          source={photo.frames?.[0] ?? photo.source}
          size={THUMB_SIZE}
        />
        {photo.frames && (
          <VideoLabel data-selo="video">
            <Icone name="filme" size="16px" />
          </VideoLabel>
        )}
        <ColorLabel $color={photo.color}>
          <Icone name="ajustar" size="18px" />
        </ColorLabel>
        {hasDay && <DayLabel>{getDayName(photo)}</DayLabel>}
        {isCover && !hasDay && <CoverLabel>Capa</CoverLabel>}
      </OpenButton>
    </Item>
  ),
);

const OpcoesDaFoto: React.FC<OpcoesDaFotoProps> = ({
  photo,
  position,
  isCover,
  onClose,
}) => {
  const setCover = useRetrospectivaStore((state) => state.setCover);
  const removePhoto = useRetrospectivaStore((state) => state.removePhoto);
  const setPhotoColor = useRetrospectivaStore((state) => state.setPhotoColor);
  const setFraming = useRetrospectivaStore((state) => state.setFraming);
  const focusRatio = useRetrospectivaStore((state) => state.focusRatio);
  const colors = useMemo(
    () => [
      ...createPhotoSwatches([
        ...new Set([photo.originalColor, ...extractColors(photo.source)]),
      ]).colors,
      ...SYMBOL_COLORS,
    ],
    [photo.originalColor, photo.source],
  );

  const isCalendar = useRetrospectivaStore(
    (state) => state.model === "calendar",
  );
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(
    () => containerRef.current?.scrollIntoView({ block: "nearest" }),
    [],
  );

  const handleRemove = () => {
    onClose();
    removePhoto(photo.id);
  };

  return (
    <Container
      ref={containerRef}
      role="group"
      aria-label={`Opções ${getTarget(photo, position)}`}
    >
      <Toolbar>
        <ActionButton onClick={onClose}>
          <Icone name="voltar" size="1rem" />
          {isCalendar ? getDayName(photo) : `${getKind(photo)} ${position}`}
        </ActionButton>
        <ActionButton
          variant={isCover ? "primary" : "secondary"}
          aria-pressed={isCover}
          onClick={() => setCover(photo.id)}
        >
          <Icone name="capaFinal" size="1rem" />
          Capa
        </ActionButton>
        <ActionButton onClick={handleRemove}>
          <Icone name="remover" size="1rem" />
          Remover
        </ActionButton>
      </Toolbar>
      <EnquadramentoDaMidia
        framing={photo.framing}
        source={photo.source}
        ratio={focusRatio}
        onChange={(framing) => setFraming(photo.id, framing)}
      />
      {isCalendar && <ControleDoDia photo={photo} />}
      {photo.clip && <TrechoDoVideo photo={photo} />}
      <FaixaDeCores
        label={`Cor ${getTarget(photo, position)}`}
        value={photo.color}
        colors={colors}
        onChange={(color) => setPhotoColor(photo.id, color)}
        action={
          <RestoreButton
            type="button"
            aria-label="Restaurar cor original"
            title="Restaurar cor original"
            disabled={photo.color === photo.originalColor}
            onClick={() => setPhotoColor(photo.id, photo.originalColor)}
          >
            Restaurar
          </RestoreButton>
        }
      />
    </Container>
  );
};

export const GerenciadorDeFotos: React.FC<GerenciadorDeFotosProps> = ({
  openFilePicker,
}) => {
  const photos = useRetrospectivaStore((state) => state.photos);
  const coverId = useRetrospectivaStore(selectCoverId);
  const clearPhotos = useRetrospectivaStore((state) => state.clearPhotos);
  const openPhotoId = useRetrospectivaStore((state) => state.focusId);
  const setOpenPhotoId = useRetrospectivaStore((state) => state.setFocus);
  const model = useRetrospectivaStore((state) => state.model);
  const calendarMonth = useRetrospectivaStore((state) => state.calendarMonth);
  const isCalendar = model === "calendar";
  const listed = photos.map((photo, index) => ({ photo, position: index + 1 }));
  if (isCalendar) {
    listed.sort(
      (first, second) =>
        (first.photo.day ?? Infinity) - (second.photo.day ?? Infinity),
    );
  }
  const openIndex = photos.findIndex(({ id }) => id === openPhotoId);
  const limit = getItemLimit({ model, calendarMonth });
  const isFull = photos.length >= limit;

  if (openIndex >= 0) {
    return (
      <OpcoesDaFoto
        key={openPhotoId}
        photo={photos[openIndex]}
        position={openIndex + 1}
        isCover={openPhotoId === coverId}
        onClose={() => setOpenPhotoId(null)}
      />
    );
  }

  return (
    <Container>
      <Toolbar>
        <Button
          variant="primary"
          style={{ flex: 1 }}
          disabled={isFull}
          onClick={openFilePicker}
        >
          <Icone name="mais" size="1.1rem" />
          Adicionar mídia
        </Button>
        {photos.length > 0 && <Button onClick={clearPhotos}>Limpar</Button>}
      </Toolbar>
      <Text size="0.75rem" color="muted" style={{ lineHeight: 1.4 }}>
        {photos.length > 0
          ? [
              `${photos.length}/${limit} · Toque na miniatura${isCalendar ? " ou no dia do calendário para trocar o dia," : " para"} enquadrar, mudar a cor ou definir a capa.`,
              getCalendarNotice({ model, calendarMonth, photos }),
            ]
              .filter(Boolean)
              .join(" ")
          : getMediaHint({ model, calendarMonth })}
      </Text>
      {photos.length > 0 && (
        <Grid>
          {listed.map(({ photo, position }) => (
            <Miniatura
              key={photo.id}
              photo={photo}
              position={position}
              isCover={photo.id === coverId}
              hasDay={isCalendar}
              onOpen={setOpenPhotoId}
            />
          ))}
        </Grid>
      )}
    </Container>
  );
};
