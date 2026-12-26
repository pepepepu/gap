import { memo } from "react";
import styled from "styled-components";
import { VEIL_OPTIONS } from "../../../constants/opcoesRetrospectiva";
import type { useImagemDeFundo } from "../../../hooks/useImagemDeFundo";
import { useRetrospectivaStore } from "../../../store/useRetrospectivaStore";
import { onMobile } from "../../../styles/mobile";
import { Button, Icone, MiniaturaDeFoto, Text } from "../../atoms";
import { FaixaRolavel, SelectionGroup } from "../../molecules";

interface ControleImagemDeFundoProps {
  loader: Pick<
    ReturnType<typeof useImagemDeFundo>,
    "isLoading" | "openFilePicker" | "choosePhoto" | "removeBackground"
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

export const ControleImagemDeFundo = memo<ControleImagemDeFundoProps>(
  ({ loader }) => {
    const { isLoading, openFilePicker, choosePhoto, removeBackground } = loader;
    const photos = useRetrospectivaStore((state) => state.photos);
    const background = useRetrospectivaStore((state) => state.background);
    const veil = useRetrospectivaStore((state) => state.veil);
    const updateSettings = useRetrospectivaStore(
      (state) => state.updateSettings,
    );
    const uploadLabel = background
      ? "Trocar imagem de fundo"
      : "Enviar imagem de fundo";

    return (
      <>
        <Row>
          <Button
            variant={background ? "secondary" : "primary"}
            disabled={isLoading}
            aria-label={uploadLabel}
            title={uploadLabel}
            isSquare={photos.length > 0}
            style={photos.length > 0 ? undefined : { flex: 1 }}
            onClick={openFilePicker}
          >
            <Icone name="enviar" size="1.1rem" />
            {photos.length === 0 &&
              (isLoading ? "Lendo" : background ? "Trocar" : "Enviar imagem")}
          </Button>
          {background && (
            <Button
              isSquare
              aria-label="Remover imagem de fundo"
              title="Remover imagem de fundo"
              onClick={removeBackground}
            >
              <Icone name="remover" size="1.1rem" />
            </Button>
          )}
          {photos.length > 0 && (
            <Photos role="group" aria-label="Fotos para o fundo">
              {photos.map((photo, index) => {
                const isActive = background?.photoId === photo.id;
                return (
                  <PhotoButton
                    key={photo.id}
                    type="button"
                    $isActive={isActive}
                    aria-pressed={isActive}
                    aria-label={`Usar a foto ${index + 1} como fundo`}
                    onClick={() => choosePhoto(photo)}
                  >
                    <MiniaturaDeFoto source={photo.source} size={88} />
                  </PhotoButton>
                );
              })}
            </Photos>
          )}
        </Row>
        {background ? (
          <SelectionGroup
            label="Véu sobre a imagem"
            mobileLabel="Véu"
            value={veil}
            onChange={(value) => updateSettings({ veil: value })}
            options={VEIL_OPTIONS}
            isDense
          />
        ) : (
          <Text size="0.75rem" color="muted" style={{ lineHeight: 1.5 }}>
            {photos.length > 0
              ? "Envie uma imagem ou escolha uma das fotos."
              : "A imagem fica fixa atrás de toda a retrospectiva."}
          </Text>
        )}
      </>
    );
  },
);
