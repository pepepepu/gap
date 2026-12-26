import React, { useState } from "react";
import styled from "styled-components";
import { useShallow } from "zustand/react/shallow";
import { FONT_OPTIONS, type SelectionOption } from "../../../constants/opcoes";
import {
  CAPTION_OPTIONS,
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
import { formatSeconds } from "../../../utils/tempo";
import { Button, Icone, Text } from "../../atoms";
import { FaixaDeCores, LabelInput, SelectionGroup } from "../../molecules";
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

const Note = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 44px;
`;

const Duration = styled.p`
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.8125rem;
  font-weight: 600;
  white-space: nowrap;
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
        hideTitleOnMobile
      />
      {model === "single" ? (
        <SelectionGroup
          label="Proporção do vão"
          mobileLabel="Proporção"
          value={gapRatio}
          onChange={(value) => updateSettings({ gapRatio: value })}
          options={RATIO_OPTIONS}
          isDense
        />
      ) : (
        <>
          <SelectionGroup
            label="Quantidade de vãos"
            mobileLabel="Vãos"
            value={gridSize}
            onChange={(value) => updateSettings({ gridSize: value })}
            options={GRID_OPTIONS}
          />
          <SelectionGroup
            label="Coreografia"
            mobileLabel="Entrada"
            value={choreography}
            onChange={(value) => updateSettings({ choreography: value })}
            options={CHOREOGRAPHY_OPTIONS}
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
          onChange={(event) => updateSettings({ leftText: event.target.value })}
        />
        <LabelInput
          label="Direita"
          placeholder="Texto"
          value={rightText}
          maxLength={MAX_SIDE_TEXT}
          autoComplete="off"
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
        hideLabelsOnMobile
        hideTitleOnMobile
      />
      <SelectionGroup
        label="Fonte"
        value={font}
        onChange={(value) => updateSettings({ font: value })}
        options={FONT_OPTIONS}
        hideTitleOnMobile
        optionMinWidth={56}
      />
      <SelectionGroup
        label="Ficha técnica"
        mobileLabel="Ficha"
        value={hasCaption ? "visivel" : "oculta"}
        onChange={(value) =>
          updateSettings({ hasCaption: value === "visivel" })
        }
        options={CAPTION_OPTIONS}
      />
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
        label="Cor de"
        value={target}
        onChange={setTarget}
        options={TARGET_OPTIONS}
        hideTitleOnMobile
      />
      {isPaper ? (
        <SelectionGroup
          key="papel"
          label="Modo do fundo"
          value={paperMode}
          onChange={(value) => updateSettings({ paperMode: value })}
          options={PAPER_MODE_OPTIONS}
          optionMinWidth={120}
          isDense
          hideTitleOnMobile
        />
      ) : (
        <SelectionGroup
          key="simbolo"
          label="Modo dos símbolos"
          value={symbolMode}
          onChange={(value) => updateSettings({ symbolMode: value })}
          options={COLOR_MODE_OPTIONS}
          isDense
          hideTitleOnMobile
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
          colors={SYMBOL_COLORS}
          onChange={(value) => updateSettings({ symbolColor: value })}
        >
          <Button
            variant={symbolColor === null ? "primary" : "secondary"}
            aria-pressed={symbolColor === null}
            onClick={() => updateSettings({ symbolColor: null })}
          >
            <Icone name="texto" size="1.1rem" />
            Do texto
          </Button>
        </FaixaDeCores>
      )}
      {mode === "foto" && (
        <Note>
          <Text size="0.75rem" color="muted" style={{ lineHeight: 1.5 }}>
            A cor sai de cada foto. Para trocar a de uma foto, toque no quadrado
            colorido da miniatura em Fotos.
          </Text>
        </Note>
      )}
      {mode === "aleatorio" && (
        <Note>
          <Text size="0.75rem" color="muted" style={{ lineHeight: 1.5 }}>
            Alterna entre as cores do gap[].
          </Text>
          <Button onClick={shuffleSeed}>
            <Icone name="embaralhar" size="1.1rem" />
            Sortear
          </Button>
        </Note>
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
      <Note>
        <Duration aria-label="Duração do ciclo">
          <Icone name="duracao" size="1.1rem" />
          {formatSeconds(obterDuracaoCicloMs(scene))} · {getImageCount(scene)}{" "}
          frames
        </Duration>
        {order === "aleatoria" && (
          <Button onClick={shuffleSeed}>
            <Icone name="embaralhar" size="1.1rem" />
            Sortear
          </Button>
        )}
      </Note>
      <SelectionGroup
        label="Velocidade"
        value={pace}
        onChange={(value) => updateSettings({ pace: value })}
        options={PACE_OPTIONS}
        isDense
      />
      <SelectionGroup
        label="Ordem"
        value={order}
        onChange={(value) => updateSettings({ order: value })}
        options={ORDER_OPTIONS}
        hideTitleOnMobile
        isDense
      />
      <SelectionGroup
        label="Pausa na capa"
        mobileLabel="Pausa"
        value={coverPause}
        onChange={(value) => updateSettings({ coverPause: value })}
        options={PAUSE_OPTIONS}
        isDense
        optionMinWidth={56}
      />
    </>
  );
};
