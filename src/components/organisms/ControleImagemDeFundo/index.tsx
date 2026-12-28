import React, { useState } from "react";
import styled from "styled-components";
import { VEIL_OPTIONS } from "../../../constants/opcoesRetrospectiva";
import type { useImagemDeFundo } from "../../../hooks/useImagemDeFundo";
import { useRetrospectivaStore } from "../../../store/useRetrospectivaStore";
import { onMobile } from "../../../styles/mobile";
import { Button, Icone, MiniaturaDeFoto } from "../../atoms";
import { FaixaRolavel, Grupo, SelectionGroup } from "../../molecules";

interface ControleImagemDeFundoProps {
  loader: Pick<
    ReturnType<typeof useImagemDeFundo>,
    "openFilePicker" | "choosePhoto" | "removeBackground"
  >;
}

const Row = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;

  ${onMobile} {
    flex-wrap: nowrap;
  }
`;

const Settings = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1.5rem;

  ${onMobile} {
    flex-direction: row;
    gap: 12px;

    & > :last-child {
      flex: 1;
      min-width: 0;
    }
  }
`;

const Photos = styled(FaixaRolavel)`
  display: flex;
  flex-wrap: wrap;
  flex-basis: 100%;
  gap: 6px;

  ${onMobile} {
    flex-wrap: nowrap;
  }
`;

const PhotoButton = styled.button<{ $isActive: boolean }>`
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  border: ${({ theme, $isActive }) =>
    $isActive
      ? `4px solid ${theme.colors.ink}`
      : `1px solid ${theme.colors.muted}`};
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
`;

export const ControleImagemDeFundo: React.FC<ControleImagemDeFundoProps> = ({
  loader,
}) => {
  const { openFilePicker, choosePhoto, removeBackground } = loader;
  const photos = useRetrospectivaStore((state) => state.photos);
  const background = useRetrospectivaStore((state) => state.background);
  const veil = useRetrospectivaStore((state) => state.veil);
  const updateSettings = useRetrospectivaStore((state) => state.updateSettings);
  const [replaced, setReplaced] = useState<typeof background>(null);
  const hasPhotos = photos.length > 0;
  const isChoosing = background === null || replaced === background;

  if (isChoosing) {
    return (
      <Grupo label="Imagem de fundo">
        <Row>
          <Button
            variant="primary"
            aria-label="Enviar imagem de fundo"
            isSquare={hasPhotos}
            style={hasPhotos ? undefined : { flex: 1 }}
            onClick={openFilePicker}
          >
            <Icone name="enviar" size="1.1rem" />
            {!hasPhotos && "Enviar imagem"}
          </Button>
          {hasPhotos && (
            <Photos role="group" aria-label="Mídia para o fundo">
              {photos.map((photo, index) => {
                const isActive = background?.photoId === photo.id;
                return (
                  <PhotoButton
                    key={photo.id}
                    type="button"
                    $isActive={isActive}
                    aria-pressed={isActive}
                    aria-label={`Usar ${photo.frames ? "um quadro do vídeo" : "a foto"} ${index + 1} como fundo`}
                    onClick={() => {
                      choosePhoto(photo);
                      setReplaced(null);
                    }}
                  >
                    <MiniaturaDeFoto source={photo.source} size={88} />
                  </PhotoButton>
                );
              })}
            </Photos>
          )}
        </Row>
      </Grupo>
    );
  }

  return (
    <Settings>
      <Grupo label="Imagem de fundo" mobileLabel="Imagem">
        <Row>
          <Button
            isSquare
            aria-label="Trocar imagem de fundo"
            title="Trocar imagem de fundo"
            onClick={() =>
              hasPhotos ? setReplaced(background) : openFilePicker()
            }
          >
            <Icone name="enviar" size="1.1rem" />
          </Button>
          <Button
            isSquare
            aria-label="Remover imagem de fundo"
            title="Remover imagem de fundo"
            onClick={removeBackground}
          >
            <Icone name="remover" size="1.1rem" />
          </Button>
        </Row>
      </Grupo>
      <SelectionGroup
        label="Véu sobre a imagem"
        mobileLabel="Véu"
        value={veil}
        onChange={(value) => updateSettings({ veil: value })}
        options={VEIL_OPTIONS}
        isStacked
        hideIconsOnMobile
      />
    </Settings>
  );
};
