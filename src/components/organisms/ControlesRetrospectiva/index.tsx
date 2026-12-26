import React, { useState } from "react";
import styled from "styled-components";
import { useShallow } from "zustand/react/shallow";
import { FONT_OPTIONS, type SelectionOption } from "../../../constants/opcoes";
import {
  CHOREOGRAPHY_OPTIONS,
  COLOR_MODE_OPTIONS,
  GRID_OPTIONS,
  MODEL_OPTIONS,
  ORDER_OPTIONS,
  PACE_OPTIONS,
  PAPER_COLORS,
  PAPER_MODE_OPTIONS,
  PAUSE_OPTIONS,
  RATIO_OPTIONS,
  SYMBOL_COLORS,
  SYMBOL_OPTIONS,
} from "../../../constants/opcoesRetrospectiva";
import { MAX_SIDE_TEXT } from "../../../constants/retrospectiva";
import { getTextColor } from "../../../render/retrospectiva/cores";
import {
  getImageCount,
  obterDuracaoCicloMs,
} from "../../../render/retrospectiva/tempo";
import {
  selectScene,
  useRetrospectivaStore,
} from "../../../store/useRetrospectivaStore";
import { onMobile } from "../../../styles/mobile";
import { formatSeconds } from "../../../utils/tempo";
import { Button, Icone, Text } from "../../atoms";
import {
  FaixaDeCores,
  Grupo,
  LabelInput,
  SelectionGroup,
} from "../../molecules";
import { ControleImagemDeFundo } from "../ControleImagemDeFundo";

interface ControleEstiloRetrospectivaProps {
  backgroundLoader: React.ComponentProps<
    typeof ControleImagemDeFundo
  >["loader"];
}

type ColorTarget = "papel" | "simbolo";

const TARGET_OPTIONS: SelectionOption<ColorTarget>[] = [
  { label: "Fundo", value: "papel", icon: "corFixa" },
  { label: "Símbolos", value: "simbolo", icon: "simbolo" },
];

const Fields = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
`;

const FontRow = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1.5rem;

  ${onMobile} {
    flex-direction: row;
    align-items: flex-end;
    gap: 8px;

    & > :first-child {
      flex: 1;
      min-width: 0;
    }
  }
`;

const WideText = styled.span`
  ${onMobile} {
    display: none;
  }
`;

const Duration = styled.span`
  color: ${({ theme }) => theme.colors.ink};
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 14px;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
`;

const ShuffleButton = styled(Button)`
  ${onMobile} {
    width: 44px;
    padding: 0;

    & > span:last-child {
      display: none;
    }
  }
`;

const TextSwatch = styled.button<{ $isActive: boolean }>`
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid ${({ theme }) => theme.colors.muted};
  background-color: ${({ theme, $isActive }) =>
    $isActive ? theme.colors.ink : theme.colors.surface};
  color: ${({ theme, $isActive }) =>
    $isActive ? theme.colors.surface : theme.colors.ink};
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
`;

export const ControleModelo: React.FC = () => {
  const model = useRetrospectivaStore((state) => state.model);
  const gapRatio = useRetrospectivaStore((state) => state.gapRatio);
  const gridSize = useRetrospectivaStore((state) => state.gridSize);
  const choreography = useRetrospectivaStore((state) => state.choreography);
  const updateSettings = useRetrospectivaStore((state) => state.updateSettings);

  return (
    <>
      <SelectionGroup
        label="Modelo"
        value={model}
        onChange={(value) => updateSettings({ model: value })}
        options={MODEL_OPTIONS}
        isStacked
      />
      {model === "single" ? (
        <SelectionGroup
          label="Proporção do vão"
          mobileLabel="Proporção"
          value={gapRatio}
          onChange={(value) => updateSettings({ gapRatio: value })}
          options={RATIO_OPTIONS}
          isStacked
          hideIconsOnMobile
        />
      ) : (
        <>
          <SelectionGroup
            label="Quantidade de vãos"
            mobileLabel="Vãos"
            value={gridSize}
            onChange={(value) => updateSettings({ gridSize: value })}
            options={GRID_OPTIONS}
            isStacked
            hideIconsOnMobile
          />
          <SelectionGroup
            label="Coreografia"
            mobileLabel="Entrada"
            value={choreography}
            onChange={(value) => updateSettings({ choreography: value })}
            options={CHOREOGRAPHY_OPTIONS}
            isStacked
            hideIconsOnMobile
          />
        </>
      )}
    </>
  );
};

export const ControleTextoRetrospectiva: React.FC = () => {
  const leftText = useRetrospectivaStore((state) => state.leftText);
  const rightText = useRetrospectivaStore((state) => state.rightText);
  const symbol = useRetrospectivaStore((state) => state.symbol);
  const font = useRetrospectivaStore((state) => state.font);
  const hasCaption = useRetrospectivaStore((state) => state.hasCaption);
  const updateSettings = useRetrospectivaStore((state) => state.updateSettings);

  return (
    <>
      <Fields>
        <LabelInput
          label="Esquerda"
          placeholder="Texto"
          value={leftText}
          maxLength={MAX_SIDE_TEXT}
          autoComplete="off"
          isLabelVisible
          onChange={(event) => updateSettings({ leftText: event.target.value })}
        />
        <LabelInput
          label="Direita"
          placeholder="Texto"
          value={rightText}
          maxLength={MAX_SIDE_TEXT}
          autoComplete="off"
          isLabelVisible
          onChange={(event) =>
            updateSettings({ rightText: event.target.value })
          }
        />
      </Fields>
      <SelectionGroup
        label="Símbolo"
        value={symbol}
        onChange={(value) => updateSettings({ symbol: value })}
        options={SYMBOL_OPTIONS}
        isStacked
        hideLabelsOnMobile
      />
      <FontRow>
        <SelectionGroup
          label="Fonte"
          value={font}
          onChange={(value) => updateSettings({ font: value })}
          options={FONT_OPTIONS}
          isStacked
          optionMinWidth={56}
        />
        <Button
          variant={hasCaption ? "primary" : "secondary"}
          aria-pressed={hasCaption}
          aria-label="Ficha técnica"
          onClick={() => updateSettings({ hasCaption: !hasCaption })}
        >
          <span>
            Ficha<WideText> técnica</WideText>
          </span>
        </Button>
      </FontRow>
    </>
  );
};

export const ControleEstiloRetrospectiva: React.FC<
  ControleEstiloRetrospectivaProps
> = ({ backgroundLoader }) => {
  const [target, setTarget] = useState<ColorTarget>("papel");
  const paperMode = useRetrospectivaStore((state) => state.paperMode);
  const paperColor = useRetrospectivaStore((state) => state.paperColor);
  const symbolMode = useRetrospectivaStore((state) => state.symbolMode);
  const symbolColor = useRetrospectivaStore((state) => state.symbolColor);
  const updateSettings = useRetrospectivaStore((state) => state.updateSettings);
  const shuffleSeed = useRetrospectivaStore((state) => state.shuffleSeed);
  const isPaper = target === "papel";
  const mode = isPaper ? paperMode : symbolMode;

  return (
    <>
      <SelectionGroup
        label="Aplicar cor em"
        value={target}
        onChange={setTarget}
        options={TARGET_OPTIONS}
        isStacked
      />
      {isPaper ? (
        <SelectionGroup
          key="papel"
          label="Modo do fundo"
          mobileLabel="Modo"
          value={paperMode}
          onChange={(value) => updateSettings({ paperMode: value })}
          options={PAPER_MODE_OPTIONS}
          isStacked
          hideIconsOnMobile
          optionMinWidth={120}
        />
      ) : (
        <SelectionGroup
          key="simbolo"
          label="Modo dos símbolos"
          mobileLabel="Modo"
          value={symbolMode}
          onChange={(value) => updateSettings({ symbolMode: value })}
          options={COLOR_MODE_OPTIONS}
          isStacked
          hideIconsOnMobile
        />
      )}
      {mode === "imagem" && <ControleImagemDeFundo loader={backgroundLoader} />}
      {mode === "fixo" && isPaper && (
        <FaixaDeCores
          label="Cor do fundo"
          value={paperColor}
          colors={PAPER_COLORS}
          onChange={(value) => updateSettings({ paperColor: value })}
        />
      )}
      {mode === "fixo" && !isPaper && (
        <FaixaDeCores
          label="Cor dos símbolos"
          value={symbolColor ?? getTextColor(paperColor)}
          selected={symbolColor}
          colors={SYMBOL_COLORS}
          onChange={(value) => updateSettings({ symbolColor: value })}
          leading={
            <TextSwatch
              type="button"
              $isActive={symbolColor === null}
              aria-pressed={symbolColor === null}
              aria-label="Mesma cor do texto"
              title="Mesma cor do texto"
              onClick={() => updateSettings({ symbolColor: null })}
            >
              <Icone name="texto" size="1.25rem" />
            </TextSwatch>
          }
        />
      )}
      {mode === "foto" && (
        <Text size="0.75rem" color="muted" style={{ lineHeight: 1.5 }}>
          A cor sai de cada foto. Para trocar, toque no quadrado colorido da
          miniatura em Fotos.
        </Text>
      )}
      {mode === "aleatorio" && (
        <Grupo label="Cores do gap[]">
          <Button fullWidth onClick={shuffleSeed}>
            Sortear outra ordem
          </Button>
        </Grupo>
      )}
    </>
  );
};

export const ControleRitmo: React.FC = () => {
  const scene = useRetrospectivaStore(useShallow(selectScene));
  const updateSettings = useRetrospectivaStore((state) => state.updateSettings);
  const shuffleSeed = useRetrospectivaStore((state) => state.shuffleSeed);
  const { pace, order, coverPause } = scene;

  return (
    <>
      <SelectionGroup
        label="Velocidade"
        value={pace}
        onChange={(value) => updateSettings({ pace: value })}
        options={PACE_OPTIONS}
        aside={
          <Duration aria-label="Duração do ciclo">
            {formatSeconds(obterDuracaoCicloMs(scene))} · {getImageCount(scene)}{" "}
            frames
          </Duration>
        }
        isStacked
        hideIconsOnMobile
      />
      <SelectionGroup
        label="Ordem"
        value={order}
        onChange={(value) => updateSettings({ order: value })}
        options={ORDER_OPTIONS}
        action={
          order === "aleatoria" && (
            <ShuffleButton
              aria-label="Sortear outra ordem"
              title="Sortear outra ordem"
              onClick={shuffleSeed}
            >
              <Icone name="embaralhar" size="1.1rem" />
              <span>Sortear</span>
            </ShuffleButton>
          )
        }
        isStacked
        hideIconsOnMobile
      />
      <SelectionGroup
        label="Pausa na capa"
        mobileLabel="Pausa"
        value={coverPause}
        onChange={(value) => updateSettings({ coverPause: value })}
        options={PAUSE_OPTIONS}
        isStacked
        optionMinWidth={56}
      />
    </>
  );
};
