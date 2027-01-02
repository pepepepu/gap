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
  PULSE_START_OPTIONS,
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
  MAX_TARGETS,
  MAX_WORD,
  PULSE_FLASH_RANGE,
  PULSE_INTERVAL_RANGE,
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
  clearTargets,
  removeTarget,
  trackMarkedTargets,
} from "../../../hooks/analiseDoRastro";
import { useMobile } from "../../../hooks/useMobile";
import { hasVisibleTargets } from "../../../render/rastro/alvos";
import { getTargetLabel } from "../../../render/rastro/ancoras";
import { EXAMPLE_DURATION } from "../../../render/rastro/exemplo";
import { getMaxFlash } from "../../../render/rastro/pulso";
import {
  selectHasChanges,
  useRastroStore,
  type RastroState,
} from "../../../store/useRastroStore";
import { onMobile } from "../../../styles/mobile";
import { formatSeconds } from "../../../utils/tempo";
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
  grid-template-columns: minmax(0, 1fr) 176px;
  gap: 8px;
`;

const LoadButton = styled(Button)`
  ${onMobile} {
    gap: 6px;
    padding: 0 4px;
    font-size: 0.75rem;
  }
`;

const LongLabel = styled.span`
  @media (max-width: 359px) {
    display: none;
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

const NEW_TARGET = "novo";
const MIN_LOSS = 4;

const TargetActions = styled.div`
  display: flex;
  gap: 8px;

  & > button {
    flex: 1 1 auto;
    padding: 0 8px;
  }

  ${onMobile} {
    & > button {
      font-size: 0.75rem;
    }
  }
`;

const findLoss = ({ map, targets }: RastroState) => {
  if (!map || targets.some(({ isTracked }) => !isTracked)) return null;
  for (const { id } of targets) {
    let missing = 0;
    for (const { time, targets: seen } of map.samples) {
      missing = seen.some((target) => target.id === id) ? 0 : missing + 1;
      if (missing === MIN_LOSS) {
        const start = time - (MIN_LOSS - 1) * map.step;
        return `${getTargetLabel(id)} some aos ${formatSeconds(start)}. Se ainda está em cena, selecione, vá até lá e toque nele.`;
      }
    }
  }
  return null;
};

const getTargetHint = (state: RastroState) => {
  const { targets, selectedTarget } = state;
  if (targets.length === 0) return "Toque em até 5 objetos no vídeo.";
  if (selectedTarget !== null) {
    return `Toque no vídeo para reposicionar o ${getTargetLabel(selectedTarget)} neste instante.`;
  }
  if (selectHasChanges(state)) {
    return targets.length < MAX_TARGETS
      ? "Marque outro objeto ou toque em Rastrear."
      : "Toque em Rastrear.";
  }
  return findLoss(state) ?? "Se um alvo escapar, selecione e toque de novo.";
};

const ControleDoAlvo: React.FC = () => {
  const targets = useRastroStore((state) => state.targets);
  const selectedTarget = useRastroStore((state) => state.selectedTarget);
  const selectTarget = useRastroStore((state) => state.selectTarget);
  const nextSize = useRastroStore((state) => state.targetSize);
  const viewTime = useRastroStore((state) => state.viewTime);
  const requestTime = useRastroStore((state) => state.requestTime);
  const length = useRastroStore(
    (state) => state.clip?.length ?? EXAMPLE_DURATION / 1000,
  );
  const hasChanges = useRastroStore(selectHasChanges);
  const hint = useRastroStore(getTargetHint);
  const hasTargets = targets.length > 0;
  const selected = targets.find(({ id }) => id === selectedTarget);
  const isFull = targets.length === MAX_TARGETS;
  const options = targets.map(({ id }) => ({
    label: getTargetLabel(id),
    name: `Alvo ${getTargetLabel(id)}`,
    value: String(id),
  }));

  return (
    <>
      <Text
        role="status"
        size="0.75rem"
        weight={hasTargets ? "400" : "700"}
        style={{ lineHeight: 1.4 }}
      >
        {hasTargets && `${targets.length}/${MAX_TARGETS} · `}
        {hint}
      </Text>
      {hasTargets && (
        <SelectionGroup
          label="Alvos"
          hideTitleOnMobile
          value={selected ? String(selected.id) : NEW_TARGET}
          onChange={(value) =>
            selectTarget(
              value === NEW_TARGET || value === String(selectedTarget)
                ? null
                : Number(value),
            )
          }
          options={
            isFull
              ? options
              : [
                  ...options,
                  { label: "+", name: "Novo alvo", value: NEW_TARGET },
                ]
          }
          isStacked
          optionMinWidth={44}
        />
      )}
      <TargetActions>
        <Button
          variant={hasChanges ? "primary" : "secondary"}
          disabled={!hasTargets}
          onClick={() => void trackMarkedTargets()}
        >
          Rastrear
        </Button>
        {selected && (
          <Button onClick={() => removeTarget(selected.id)}>
            Remover {getTargetLabel(selected.id)}
          </Button>
        )}
        {hasTargets && <Button onClick={clearTargets}>Limpar todos</Button>}
      </TargetActions>
      <SelectionGroup
        label={
          selected
            ? `Tamanho do ${getTargetLabel(selected.id)}`
            : "Tamanho do alvo"
        }
        value={selected?.size ?? nextSize}
        onChange={changeTargetSize}
        options={TARGET_SIZE_OPTIONS}
        isStacked
        optionMinWidth={44}
      />
      <Slider
        label="Instante"
        value={Math.min(viewTime, length)}
        displayValue={formatSeconds(viewTime * 1000)}
        min={0}
        max={length}
        step={0.1}
        onChange={requestTime}
        isStacked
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
      aria-label={clip ? "Trocar vídeo" : "Carregar vídeo"}
      variant={clip ? "secondary" : "primary"}
      onClick={openFilePicker}
    >
      <Icone name="filme" size="1.1rem" />
      <span>
        {clip ? "Trocar" : "Carregar"}
        <LongLabel> vídeo</LongLabel>
      </span>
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
      <SelectionGroup
        label="Conexões"
        value={hasLinks ? "ligadas" : "desligadas"}
        onChange={(value) => updateSettings({ hasLinks: value === "ligadas" })}
        options={LINK_OPTIONS}
        isStacked
      />
      {!isTarget && (
        <>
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

const ControleDoPulso: React.FC = () => {
  const interval = useRastroStore((state) => state.pulseInterval);
  const flash = useRastroStore((state) => state.pulseFlash);
  const start = useRastroStore((state) => state.pulseStart);
  const duration = useRastroStore(({ clip }) =>
    clip ? clip.length * 1000 : EXAMPLE_DURATION,
  );
  const updateSettings = useRastroStore((state) => state.updateSettings);

  return (
    <>
      <Slider
        label="A cada"
        value={interval}
        displayValue={formatSeconds(interval)}
        {...PULSE_INTERVAL_RANGE}
        onChange={(value) => updateSettings({ pulseInterval: value })}
        isStacked
      />
      <Slider
        label="Duração do flash"
        value={flash}
        displayValue={formatSeconds(flash)}
        {...PULSE_FLASH_RANGE}
        max={getMaxFlash(interval)}
        onChange={(value) => updateSettings({ pulseFlash: value })}
        isStacked
      />
      {duration <= interval - flash && (
        <Text role="status" size="0.75rem" style={{ lineHeight: 1.4 }}>
          O trecho acaba antes do primeiro flash. Diminua o intervalo.
        </Text>
      )}
      <SelectionGroup
        label="Começar em"
        value={start}
        onChange={(value) => updateSettings({ pulseStart: value })}
        options={PULSE_START_OPTIONS}
        isStacked
      />
    </>
  );
};

const ControleFundo: React.FC = () => {
  const background = useRastroStore((state) => state.background);
  const paperColor = useRastroStore((state) => state.paperColor);
  const pulseColor = useRastroStore((state) => state.pulseColor);
  const mediaPalette = useRastroStore((state) => state.mediaPalette);
  const updateSettings = useRastroStore((state) => state.updateSettings);
  const isMobile = useMobile();
  const isPulse = background === "pulso";
  const color = isPulse ? pulseColor : paperColor;
  const changeColor = (value: string) =>
    updateSettings(isPulse ? { pulseColor: value } : { paperColor: value });

  return (
    <>
      <SelectionGroup
        label="Fundo do vídeo"
        mobileLabel="Fundo"
        value={background}
        onChange={(value) => updateSettings({ background: value })}
        options={TRACE_BACKGROUND_OPTIONS}
        isStacked
        optionMinWidth={isMobile ? 44 : 120}
      />
      {isPulse && <ControleDoPulso />}
      <FaixaDeCores
        label="Cor do fundo"
        value={color}
        colors={TRACE_PAPER_COLORS}
        onChange={changeColor}
      />
      {(isPulse || background === "vazado") && mediaPalette.length > 0 && (
        <FaixaDeCores
          label="Da mídia"
          value={color}
          colors={mediaPalette.map((value, index) => ({
            name: `Cor ${index + 1} do vídeo`,
            value,
          }))}
          onChange={changeColor}
          hasHexField={false}
        />
      )}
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
