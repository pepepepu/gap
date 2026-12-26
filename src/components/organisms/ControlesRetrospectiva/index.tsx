import React from "react";
import styled from "styled-components";
import { FONT_OPTIONS } from "../../../constants/opcoes";
import {
  CAPTION_OPTIONS,
  PACE_OPTIONS,
  PAPER_SWATCHES,
  SYMBOL_OPTIONS,
} from "../../../constants/opcoesRetrospectiva";
import { MAX_SIDE_TEXT } from "../../../constants/retrospectiva";
import { useRetrospectivaStore } from "../../../store/useRetrospectivaStore";
import { onMobile } from "../../../styles/mobile";
import { Rotulo } from "../../atoms";
import { LabelInput, SelectionGroup, SeletorDeCor } from "../../molecules";

const Fields = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
`;

const PaperTitle = styled.div`
  margin-bottom: 10px;

  ${onMobile} {
    display: none;
  }
`;

export const ControleTextoRetrospectiva: React.FC = () => {
  const { leftText, rightText, symbol, font, updateSettings } =
    useRetrospectivaStore();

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
    </>
  );
};

export const ControleEstiloRetrospectiva: React.FC = () => {
  const paperColor = useRetrospectivaStore((state) => state.paperColor);
  const setPaperColor = useRetrospectivaStore((state) => state.setPaperColor);
  const hasCaption = useRetrospectivaStore((state) => state.hasCaption);
  const updateSettings = useRetrospectivaStore((state) => state.updateSettings);

  return (
    <>
      <SelectionGroup
        label="Ficha técnica"
        mobileLabel="Ficha"
        value={hasCaption ? "visivel" : "oculta"}
        onChange={(value) =>
          updateSettings({ hasCaption: value === "visivel" })
        }
        options={CAPTION_OPTIONS}
      />
      <div>
        <PaperTitle>
          <Rotulo label="Cor do papel" />
        </PaperTitle>
        <SeletorDeCor
          label="Cor do papel"
          value={paperColor}
          onChange={setPaperColor}
          groups={[PAPER_SWATCHES]}
        />
      </div>
    </>
  );
};

export const ControleRitmo: React.FC = () => {
  const pace = useRetrospectivaStore((state) => state.pace);
  const updateSettings = useRetrospectivaStore((state) => state.updateSettings);

  return (
    <SelectionGroup
      label="Ritmo"
      value={pace}
      onChange={(value) => updateSettings({ pace: value })}
      options={PACE_OPTIONS}
      hideTitleOnMobile
      optionMinWidth={72}
    />
  );
};
