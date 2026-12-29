import React, { useState } from "react";
import styled from "styled-components";
import { GRAIN_RANGE } from "../../../constants/composicao";
import {
  DEFAULT_CAPTION_YEAR,
  DEFAULT_INDEX_TITLE,
  MAX_CAPTION_YEAR,
  MAX_INDEX_TITLE,
} from "../../../constants/indice";
import { FONT_OPTIONS } from "../../../constants/opcoes";
import {
  INDEX_FORMAT_OPTIONS,
  INDEX_SYMBOL_MODE_OPTIONS,
  PREFIX_OPTIONS,
} from "../../../constants/opcoesIndice";
import {
  PAPER_COLORS,
  STYLE_TARGET_OPTIONS,
  SYMBOL_COLORS,
  SYMBOL_OPTIONS,
  type StyleTarget,
} from "../../../constants/opcoesRetrospectiva";
import {
  DEFAULT_CAPTION_NAME,
  MAX_CAPTION_NAME,
} from "../../../constants/retrospectiva";
import { getTextColor } from "../../../render/retrospectiva/cores";
import { useIndiceStore } from "../../../store/useIndiceStore";
import { AmostraPadrao, Button, Input, Text } from "../../atoms";
import { FaixaDeCores, Grupo, SelectionGroup, Slider } from "../../molecules";

const Fields = styled.div<{ $columns: string }>`
  display: grid;
  grid-template-columns: ${({ $columns }) => $columns};
  gap: 8px;
`;

const Field = styled(Input)`
  min-width: 0;
  height: 44px;
  padding: 0 10px;
`;

interface InterruptorProps {
  label: string;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
}

const Interruptor: React.FC<InterruptorProps> = ({ label, isOn, onChange }) => (
  <Button
    variant={isOn ? "primary" : "secondary"}
    style={{ padding: 0, fontSize: "0.75rem" }}
    aria-pressed={isOn}
    aria-label={label}
    onClick={() => onChange(!isOn)}
  >
    {isOn ? "Visível" : "Oculto"}
  </Button>
);

export const ControleLayoutDoIndice: React.FC = () => {
  const format = useIndiceStore((state) => state.format);
  const prefix = useIndiceStore((state) => state.prefix);
  const symbol = useIndiceStore((state) => state.symbol);
  const updateSettings = useIndiceStore((state) => state.updateSettings);

  return (
    <>
      <SelectionGroup
        label="Formato"
        value={format}
        onChange={(value) => updateSettings({ format: value })}
        options={INDEX_FORMAT_OPTIONS}
        isStacked
      />
      <SelectionGroup
        label="Prefixo"
        value={prefix}
        onChange={(value) => updateSettings({ prefix: value })}
        options={PREFIX_OPTIONS}
        isStacked
      />
      <SelectionGroup
        label="Símbolo"
        value={symbol}
        onChange={(value) => updateSettings({ symbol: value })}
        options={SYMBOL_OPTIONS}
        isStacked
        hideLabelsOnMobile
      />
    </>
  );
};

export const ControleTextoDoIndice: React.FC = () => {
  const font = useIndiceStore((state) => state.font);
  const hasTitle = useIndiceStore((state) => state.hasTitle);
  const title = useIndiceStore((state) => state.title);
  const hasCaption = useIndiceStore((state) => state.hasCaption);
  const captionName = useIndiceStore((state) => state.captionName);
  const captionYear = useIndiceStore((state) => state.captionYear);
  const updateSettings = useIndiceStore((state) => state.updateSettings);

  return (
    <>
      <SelectionGroup
        label="Fonte"
        value={font}
        onChange={(value) => updateSettings({ font: value })}
        options={FONT_OPTIONS}
        isStacked
        optionMinWidth={56}
      />
      <Grupo label="Cabeçalho">
        <Fields $columns="72px minmax(0, 1fr)">
          <Interruptor
            label="Mostrar cabeçalho"
            isOn={hasTitle}
            onChange={(value) => updateSettings({ hasTitle: value })}
          />
          <Field
            aria-label="Título"
            placeholder={DEFAULT_INDEX_TITLE}
            value={title}
            maxLength={MAX_INDEX_TITLE}
            autoComplete="off"
            disabled={!hasTitle}
            onChange={(event) => updateSettings({ title: event.target.value })}
          />
        </Fields>
      </Grupo>
      <Grupo label="Ficha técnica">
        <Fields $columns="72px minmax(0, 1fr) 84px">
          <Interruptor
            label="Mostrar ficha técnica"
            isOn={hasCaption}
            onChange={(value) => updateSettings({ hasCaption: value })}
          />
          <Field
            aria-label="Nome na ficha"
            placeholder={DEFAULT_CAPTION_NAME}
            value={captionName}
            maxLength={MAX_CAPTION_NAME}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            disabled={!hasCaption}
            onChange={(event) =>
              updateSettings({ captionName: event.target.value })
            }
          />
          <Field
            aria-label="Ano na ficha"
            placeholder={DEFAULT_CAPTION_YEAR}
            value={captionYear}
            maxLength={MAX_CAPTION_YEAR}
            autoComplete="off"
            disabled={!hasCaption}
            onChange={(event) =>
              updateSettings({ captionYear: event.target.value })
            }
          />
        </Fields>
      </Grupo>
    </>
  );
};

const ControleSimboloDoIndice: React.FC = () => {
  const paperColor = useIndiceStore((state) => state.paperColor);
  const symbol = useIndiceStore((state) => state.symbol);
  const symbolMode = useIndiceStore((state) => state.symbolMode);
  const symbolColor = useIndiceStore((state) => state.symbolColor);
  const updateSettings = useIndiceStore((state) => state.updateSettings);

  if (symbol === "nenhum") {
    return (
      <Text size="0.75rem" color="muted" style={{ lineHeight: 1.5 }}>
        Sem símbolo na lista. Escolha um em Layout para ajustar a cor.
      </Text>
    );
  }

  return (
    <>
      <SelectionGroup
        label="Cor padrão"
        value={symbolMode}
        onChange={(value) => updateSettings({ symbolMode: value })}
        options={INDEX_SYMBOL_MODE_OPTIONS}
        isStacked
      />
      {symbolMode === "fixo" ? (
        <FaixaDeCores
          label="Cor dos símbolos"
          value={symbolColor ?? getTextColor(paperColor)}
          selected={symbolColor}
          colors={SYMBOL_COLORS}
          onChange={(value) => updateSettings({ symbolColor: value })}
          leading={
            <AmostraPadrao
              label="Mesma cor do texto"
              icon="texto"
              isActive={symbolColor === null}
              onClick={() => updateSettings({ symbolColor: null })}
            />
          }
        />
      ) : (
        <Text size="0.75rem" color="muted" style={{ lineHeight: 1.5 }}>
          Cada linha usa a cor da própria foto. Os destaques escolhidos em Itens
          continuam valendo.
        </Text>
      )}
    </>
  );
};

export const ControleEstiloDoIndice: React.FC = () => {
  const [target, setTarget] = useState<StyleTarget>("papel");
  const paperColor = useIndiceStore((state) => state.paperColor);
  const grain = useIndiceStore((state) => state.grain);
  const updateSettings = useIndiceStore((state) => state.updateSettings);

  return (
    <>
      <SelectionGroup
        label="Ajustar"
        value={target}
        onChange={setTarget}
        options={STYLE_TARGET_OPTIONS}
        isStacked
        hideIconsOnMobile
      />
      {target === "papel" && (
        <FaixaDeCores
          label="Cor do fundo"
          value={paperColor}
          colors={PAPER_COLORS}
          onChange={(value) => updateSettings({ paperColor: value })}
        />
      )}
      {target === "simbolo" && <ControleSimboloDoIndice />}
      {target === "grao" && (
        <Slider
          label="Intensidade do grão"
          value={grain}
          displayValue={`${grain}%`}
          min={GRAIN_RANGE.min}
          max={GRAIN_RANGE.max}
          onChange={(value) => updateSettings({ grain: value })}
          isStacked
        />
      )}
    </>
  );
};
