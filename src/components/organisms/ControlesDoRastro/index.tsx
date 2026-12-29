import React, { useState } from "react";
import styled from "styled-components";
import { GRAIN_RANGE } from "../../../constants/composicao";
import { FONT_OPTIONS } from "../../../constants/opcoes";
import {
  DETECTION_OPTIONS,
  LINK_OPTIONS,
  MARK_COLOR_OPTIONS,
  MARK_COLORS,
  MARK_OPTIONS,
  MARK_SIZE_OPTIONS,
  TARGET_SIZE_OPTIONS,
  TRACE_BACKGROUND_OPTIONS,
  TRACE_FORMAT_OPTIONS,
  TRACE_PAPER_COLORS,
  TRACE_STYLE_OPTIONS,
  type TraceStyleTarget,
} from "../../../constants/opcoesRastro";
import { CAPTION_OPTIONS } from "../../../constants/opcoesRetrospectiva";
import {
  DEFAULT_WORD,
  MAX_WORD,
  SENSITIVITY_RANGE,
  TARGET_RANGE,
} from "../../../constants/rastro";
import {
  DEFAULT_CAPTION_NAME,
  MAX_CAPTION_NAME,
} from "../../../constants/retrospectiva";
import {
  changeDetection,
  changeTargetSize,
  clearTarget,
} from "../../../hooks/analiseDoRastro";
import { useMobile } from "../../../hooks/useMobile";
import { hasVisibleTargets } from "../../../render/rastro/alvos";
import { useRastroStore } from "../../../store/useRastroStore";
import { onMobile } from "../../../styles/mobile";
import { Button, Icone, Text } from "../../atoms";
import {
  FaixaDeCores,
  LabelInput,
  SelectionGroup,
  Slider,
} from "../../molecules";
import { TrechoDoRastro } from "../TrechoDoRastro";

const VideoRow = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
`;

const LoadButton = styled(Button)`
  ${onMobile} {
    gap: 6px;
    padding: 0 4px;
    font-size: 0.75rem;
  }
`;

const AvisoSemObjeto: React.FC = () => {
  const isEmpty = useRastroStore(
    ({ detection, map, sensitivity }) =>
      detection !== "alvo" &&
      map !== null &&
      !hasVisibleTargets(map, sensitivity),
  );
  if (!isEmpty) return null;

  return (
    <Text
      role="status"
      size="0.6875rem"
      weight="700"
      style={{ lineHeight: 1.3 }}
    >
      Nada detectado. Teste outro critério em Rastro ou aumente a sensibilidade.
    </Text>
  );
};

const ControleDoAlvo: React.FC = () => {
  const targetSize = useRastroStore((state) => state.targetSize);
  const anchorCount = useRastroStore((state) => state.anchors.length);
  const isLost = useRastroStore(
    ({ map }) =>
      map !== null && map.samples.every(({ targets }) => targets.length === 0),
  );
  const hasTarget = anchorCount > 0;

  return (
    <>
      <Text
        role="status"
        size="0.75rem"
        weight={hasTarget && !isLost ? "400" : "700"}
        style={{ lineHeight: 1.4 }}
      >
        {!hasTarget && "Toque no objeto no vídeo para rastrear."}
        {hasTarget &&
          (isLost
            ? "Alvo perdido. Mude a janela ou toque de novo no objeto."
            : "Se o rastro escapar, pause e toque de novo no objeto.")}
      </Text>
      <SelectionGroup
        label="Janela do alvo"
        value={targetSize}
        onChange={changeTargetSize}
        options={TARGET_SIZE_OPTIONS}
        isStacked
        action={hasTarget && <Button onClick={clearTarget}>Trocar alvo</Button>}
        optionMinWidth={44}
      />
    </>
  );
};

interface ControleVideoDoRastroProps {
  openFilePicker: () => void;
}

export const ControleVideoDoRastro: React.FC<ControleVideoDoRastroProps> = ({
  openFilePicker,
}) => {
  const isMobile = useMobile();
  const clip = useRastroStore((state) => state.clip);
  const format = useRastroStore((state) => state.format);
  const updateSettings = useRastroStore((state) => state.updateSettings);

  const loadButton = (
    <LoadButton
      fullWidth
      variant={clip ? "secondary" : "primary"}
      onClick={openFilePicker}
    >
      <Icone name="filme" size="1.1rem" />
      {clip ? "Trocar vídeo" : "Carregar vídeo"}
    </LoadButton>
  );
  const note = (
    <Text
      size="0.6875rem"
      color="muted"
      style={{ lineHeight: 1.3, textWrap: "pretty" }}
    >
      Para um melhor resultado, o objeto que se quer rastrear deve estar bem
      nítido e destacado no vídeo.
    </Text>
  );
  const formatGroup = (
    <SelectionGroup
      label="Formato"
      value={format}
      onChange={(value) => updateSettings({ format: value })}
      options={TRACE_FORMAT_OPTIONS}
      isStacked
      hideTitleOnMobile
      optionMinWidth={44}
    />
  );

  return (
    <>
      {isMobile ? (
        <>
          <VideoRow>
            {loadButton}
            {formatGroup}
          </VideoRow>
          {note}
        </>
      ) : (
        <>
          {loadButton}
          {note}
          {formatGroup}
        </>
      )}
      <AvisoSemObjeto />
      {clip && <TrechoDoRastro clip={clip} />}
    </>
  );
};

export const ControleRastro: React.FC = () => {
  const isMobile = useMobile();
  const detection = useRastroStore((state) => state.detection);
  const isTarget = detection === "alvo";
  const mark = useRastroStore((state) => state.mark);
  const markSize = useRastroStore((state) => state.markSize);
  const word = useRastroStore((state) => state.word);
  const sensitivity = useRastroStore((state) => state.sensitivity);
  const maxTargets = useRastroStore((state) => state.maxTargets);
  const hasLinks = useRastroStore((state) => state.hasLinks);
  const updateSettings = useRastroStore((state) => state.updateSettings);

  return (
    <>
      {isMobile && <AvisoSemObjeto />}
      <SelectionGroup
        label="Detectar"
        value={detection}
        onChange={(value) => void changeDetection(value)}
        options={DETECTION_OPTIONS}
        isStacked
        hideIconsOnMobile
        optionMinWidth={isMobile ? 56 : 120}
      />
      {isTarget && <ControleDoAlvo />}
      <SelectionGroup
        label="Marcação"
        value={mark}
        onChange={(value) => updateSettings({ mark: value })}
        options={MARK_OPTIONS}
        isStacked
        hideLabelsOnMobile
      />
      {mark === "palavra" && (
        <LabelInput
          label="Palavra"
          placeholder={DEFAULT_WORD}
          value={word}
          maxLength={MAX_WORD}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          isLabelVisible
          onChange={(event) => updateSettings({ word: event.target.value })}
        />
      )}
      <SelectionGroup
        label="Tamanho"
        value={markSize}
        onChange={(value) => updateSettings({ markSize: value })}
        options={MARK_SIZE_OPTIONS}
        isStacked
      />
      {!isTarget && (
        <>
          <SelectionGroup
            label="Conexões"
            value={hasLinks ? "ligadas" : "desligadas"}
            onChange={(value) =>
              updateSettings({ hasLinks: value === "ligadas" })
            }
            options={LINK_OPTIONS}
            isStacked
          />
          <Slider
            label="Sensibilidade"
            value={sensitivity}
            displayValue={`${sensitivity}%`}
            {...SENSITIVITY_RANGE}
            onChange={(value) => updateSettings({ sensitivity: value })}
            isStacked
          />
          <Slider
            label="Máx. de alvos"
            value={maxTargets}
            {...TARGET_RANGE}
            onChange={(value) => updateSettings({ maxTargets: value })}
            isStacked
          />
        </>
      )}
    </>
  );
};

const ControleFundo: React.FC = () => {
  const background = useRastroStore((state) => state.background);
  const paperColor = useRastroStore((state) => state.paperColor);
  const updateSettings = useRastroStore((state) => state.updateSettings);

  return (
    <>
      <SelectionGroup
        label="Fundo do vídeo"
        mobileLabel="Fundo"
        value={background}
        onChange={(value) => updateSettings({ background: value })}
        options={TRACE_BACKGROUND_OPTIONS}
        isStacked
        optionMinWidth={120}
      />
      <FaixaDeCores
        label="Cor do fundo"
        value={paperColor}
        colors={TRACE_PAPER_COLORS}
        onChange={(value) => updateSettings({ paperColor: value })}
      />
    </>
  );
};

const ControleMarcas: React.FC = () => {
  const markColorMode = useRastroStore((state) => state.markColorMode);
  const markColor = useRastroStore((state) => state.markColor);
  const updateSettings = useRastroStore((state) => state.updateSettings);

  return (
    <>
      <SelectionGroup
        label="Modo das marcações"
        mobileLabel="Modo"
        value={markColorMode}
        onChange={(value) => updateSettings({ markColorMode: value })}
        options={MARK_COLOR_OPTIONS}
        isStacked
        hideIconsOnMobile
      />
      {markColorMode === "fixo" && (
        <FaixaDeCores
          label="Cor das marcações"
          value={markColor}
          colors={MARK_COLORS}
          onChange={(value) => updateSettings({ markColor: value })}
        />
      )}
      {markColorMode !== "fixo" && (
        <Text size="0.75rem" color="muted" style={{ lineHeight: 1.5 }}>
          {markColorMode === "midia"
            ? "A cor sai do primeiro quadro do trecho."
            : "Cada objeto mantém a mesma cor do começo ao fim."}
        </Text>
      )}
    </>
  );
};

const ControleTextoDoRastro: React.FC = () => {
  const font = useRastroStore((state) => state.font);
  const hasCaption = useRastroStore((state) => state.hasCaption);
  const captionName = useRastroStore((state) => state.captionName);
  const updateSettings = useRastroStore((state) => state.updateSettings);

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
      <SelectionGroup
        label="Ficha técnica"
        value={hasCaption ? "visivel" : "oculta"}
        onChange={(value) =>
          updateSettings({ hasCaption: value === "visivel" })
        }
        options={CAPTION_OPTIONS}
        isStacked
      />
      <LabelInput
        label="Nome na ficha"
        placeholder={DEFAULT_CAPTION_NAME}
        value={captionName}
        maxLength={MAX_CAPTION_NAME}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        disabled={!hasCaption}
        isLabelVisible
        onChange={(event) =>
          updateSettings({ captionName: event.target.value })
        }
      />
    </>
  );
};

export const ControleEstiloDoRastro: React.FC = () => {
  const [target, setTarget] = useState<TraceStyleTarget>("fundo");
  const grain = useRastroStore((state) => state.grain);
  const updateSettings = useRastroStore((state) => state.updateSettings);

  return (
    <>
      <SelectionGroup
        label="Ajustar"
        value={target}
        onChange={setTarget}
        options={TRACE_STYLE_OPTIONS}
        isStacked
        hideIconsOnMobile
        optionMinWidth={56}
      />
      {target === "fundo" && <ControleFundo />}
      {target === "marcas" && <ControleMarcas />}
      {target === "texto" && <ControleTextoDoRastro />}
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
