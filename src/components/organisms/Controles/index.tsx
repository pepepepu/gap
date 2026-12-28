import React from "react";
import {
  CUTOUT_SIZE_RANGE,
  GRAIN_RANGE,
  MAX_TEXT_LENGTH,
  TEXT_SIZE_RANGE,
} from "../../../constants/composicao";
import {
  ALIGN_OPTIONS,
  FINISH_OPTIONS,
  FONT_OPTIONS,
  FORMAT_OPTIONS,
  ORDER_OPTIONS,
  ORIENTATION_OPTIONS,
  PRINT_OPTIONS,
  SEPARATOR_OPTIONS,
  SHAPE_OPTIONS,
} from "../../../constants/opcoes";
import {
  selectMaxCutouts,
  selectVisibleQuantity,
  useLacunaStore,
} from "../../../store/useLacunaStore";
import { LabelInput, SelectionGroup, Slider } from "../../molecules";

interface ControleTextoProps {
  lines: number;
}

interface ControleEmFaixaProps {
  isInline?: boolean;
}

interface ControleRotuladoProps {
  label: string;
}

interface ControleFormatoProps extends ControleRotuladoProps {
  hideTitleOnMobile?: boolean;
  optionMinWidth?: number;
}

export const ControleTexto: React.FC<ControleTextoProps> = ({ lines }) => {
  const text = useLacunaStore((state) => state.text);
  const setText = useLacunaStore((state) => state.setText);

  return (
    <LabelInput
      label="Texto da Composição"
      placeholder="Digite sua frase aqui..."
      value={text}
      onChange={(e) => setText(e.target.value)}
      lines={lines}
      maxLength={MAX_TEXT_LENGTH}
    />
  );
};

export const ControleFonte: React.FC = () => {
  const font = useLacunaStore((state) => state.font);
  const setFont = useLacunaStore((state) => state.setFont);

  return (
    <SelectionGroup
      label="Fonte"
      value={font}
      onChange={setFont}
      options={FONT_OPTIONS}
      hideTitleOnMobile
      optionMinWidth={56}
    />
  );
};

export const ControleAlinhamento: React.FC = () => {
  const align = useLacunaStore((state) => state.align);
  const setAlign = useLacunaStore((state) => state.setAlign);

  return (
    <SelectionGroup
      label="Alinhamento"
      mobileLabel="Alinhar"
      value={align}
      onChange={setAlign}
      options={ALIGN_OPTIONS}
      hideLabelsOnMobile
    />
  );
};

export const ControleTamanhoTexto: React.FC = () => {
  const textSize = useLacunaStore((state) => state.textSize);
  const setTextSize = useLacunaStore((state) => state.setTextSize);
  const appliedTextSize = useLacunaStore((state) => state.appliedTextSize);
  const isReduced = appliedTextSize !== null && appliedTextSize < textSize;

  return (
    <Slider
      label="Tamanho do Texto"
      mobileLabel="Tamanho"
      value={textSize}
      displayValue={isReduced ? `${textSize}→${appliedTextSize}` : undefined}
      min={TEXT_SIZE_RANGE.min}
      max={TEXT_SIZE_RANGE.max}
      onChange={setTextSize}
    />
  );
};

export const ControleFormato: React.FC<ControleFormatoProps> = ({
  label,
  hideTitleOnMobile,
  optionMinWidth,
}) => {
  const format = useLacunaStore((state) => state.format);
  const setFormat = useLacunaStore((state) => state.setFormat);

  return (
    <SelectionGroup
      label={label}
      value={format}
      onChange={setFormat}
      options={FORMAT_OPTIONS}
      hideTitleOnMobile={hideTitleOnMobile}
      optionMinWidth={optionMinWidth}
    />
  );
};

export const ControleOrientacao: React.FC<ControleRotuladoProps> = ({
  label,
}) => {
  const orientation = useLacunaStore((state) => state.orientation);
  const setOrientation = useLacunaStore((state) => state.setOrientation);

  return (
    <SelectionGroup
      label={label}
      value={orientation}
      onChange={setOrientation}
      options={ORIENTATION_OPTIONS}
    />
  );
};

export const ControleOrdem: React.FC<ControleRotuladoProps> = ({ label }) => {
  const order = useLacunaStore((state) => state.order);
  const setOrder = useLacunaStore((state) => state.setOrder);

  return (
    <SelectionGroup
      label={label}
      value={order}
      onChange={setOrder}
      options={ORDER_OPTIONS}
    />
  );
};

export const ControleSeparador: React.FC = () => {
  const separator = useLacunaStore((state) => state.separator);
  const setSeparator = useLacunaStore((state) => state.setSeparator);

  return (
    <SelectionGroup
      label="Separador"
      value={separator}
      onChange={setSeparator}
      options={SEPARATOR_OPTIONS}
      hideLabelsOnMobile
    />
  );
};

export const ControleForma: React.FC<ControleEmFaixaProps> = ({ isInline }) => {
  const shape = useLacunaStore((state) => state.shape);
  const setShape = useLacunaStore((state) => state.setShape);

  return (
    <SelectionGroup
      label="Formato do Recorte"
      mobileLabel="Forma"
      value={shape}
      onChange={setShape}
      options={SHAPE_OPTIONS}
      isInline={isInline}
      hideLabelsOnMobile
      hideTitleOnMobile
    />
  );
};

export const ControleAcabamento: React.FC<ControleEmFaixaProps> = ({
  isInline,
}) => {
  const finish = useLacunaStore((state) => state.finish);
  const setFinish = useLacunaStore((state) => state.setFinish);

  return (
    <SelectionGroup
      label="Acabamento"
      value={finish}
      onChange={setFinish}
      options={FINISH_OPTIONS}
      isInline={isInline}
      hideLabelsOnMobile
      hideTitleOnMobile
    />
  );
};

export const ControleQuantidade: React.FC = () => {
  const quantity = useLacunaStore(selectVisibleQuantity);
  const maxCutouts = useLacunaStore(selectMaxCutouts);
  const setQuantity = useLacunaStore((state) => state.setQuantity);

  return (
    <Slider
      label="Quantidade de Recortes"
      mobileLabel="Quantidade"
      value={quantity}
      min={0}
      max={maxCutouts}
      onChange={setQuantity}
    />
  );
};

export const ControleTamanhoRecorte: React.FC = () => {
  const size = useLacunaStore((state) => state.size);
  const setSize = useLacunaStore((state) => state.setSize);

  return (
    <Slider
      label="Tamanho do Recorte"
      mobileLabel="Tamanho"
      value={size}
      min={CUTOUT_SIZE_RANGE.min}
      max={CUTOUT_SIZE_RANGE.max}
      onChange={setSize}
    />
  );
};

export const ControleImpressao: React.FC = () => {
  const print = useLacunaStore((state) => state.print);
  const setPrint = useLacunaStore((state) => state.setPrint);

  return (
    <SelectionGroup
      label="Efeito de Impressão"
      value={print}
      onChange={setPrint}
      options={PRINT_OPTIONS}
      hideTitleOnMobile
      optionMinWidth={120}
    />
  );
};

export const ControleGrao: React.FC = () => {
  const grain = useLacunaStore((state) => state.grain);
  const setGrain = useLacunaStore((state) => state.setGrain);

  return (
    <Slider
      label="Grão"
      value={grain}
      displayValue={`${grain}%`}
      min={GRAIN_RANGE.min}
      max={GRAIN_RANGE.max}
      onChange={setGrain}
    />
  );
};
