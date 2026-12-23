import React from "react";
import {
  CUTOUT_SIZE_RANGE,
  MAX_TEXT_LENGTH,
  TEXT_SIZE_RANGE,
} from "../../../constants/composicao";
import {
  FORMAT_OPTIONS,
  ORDER_OPTIONS,
  ORIENTATION_OPTIONS,
  SEPARATOR_OPTIONS,
  SHAPE_OPTIONS,
} from "../../../constants/opcoes";
import {
  selectMaxCutouts,
  selectVisibleQuantity,
  useLacunaStore,
} from "../../../store/useLacunaStore";
import {
  ColorPicker,
  LabelInput,
  SelectionGroup,
  Slider,
} from "../../molecules";

interface ControleTextoProps {
  lines: number;
  borderRadius?: string;
}

interface ControleRotuladoProps {
  label: string;
}

export const ControleTexto: React.FC<ControleTextoProps> = ({
  lines,
  borderRadius,
}) => {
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
      borderRadius={borderRadius}
    />
  );
};

export const ControleTamanhoTexto: React.FC = () => {
  const textSize = useLacunaStore((state) => state.textSize);
  const setTextSize = useLacunaStore((state) => state.setTextSize);

  return (
    <Slider
      label="Tamanho do Texto"
      value={textSize}
      min={TEXT_SIZE_RANGE.min}
      max={TEXT_SIZE_RANGE.max}
      onChange={setTextSize}
    />
  );
};

export const ControleCorFundo: React.FC = () => {
  const bgColor = useLacunaStore((state) => state.bgColor);
  const setBgColor = useLacunaStore((state) => state.setBgColor);

  return (
    <ColorPicker
      text="Cor do fundo"
      bgColor={bgColor}
      setBgColor={setBgColor}
    />
  );
};

export const ControleCorTexto: React.FC = () => {
  const textColor = useLacunaStore((state) => state.textColor);
  const setTextColor = useLacunaStore((state) => state.setTextColor);

  return (
    <ColorPicker
      text="Cor do texto"
      bgColor={textColor}
      setBgColor={setTextColor}
    />
  );
};

export const ControleFormato: React.FC<ControleRotuladoProps> = ({ label }) => {
  const format = useLacunaStore((state) => state.format);
  const setFormat = useLacunaStore((state) => state.setFormat);

  return (
    <SelectionGroup
      label={label}
      value={format}
      onChange={setFormat}
      options={FORMAT_OPTIONS}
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
    />
  );
};

export const ControleForma: React.FC = () => {
  const shape = useLacunaStore((state) => state.shape);
  const setShape = useLacunaStore((state) => state.setShape);

  return (
    <SelectionGroup
      label="Formato do Recorte"
      value={shape}
      onChange={setShape}
      options={SHAPE_OPTIONS}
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
      value={size}
      min={CUTOUT_SIZE_RANGE.min}
      max={CUTOUT_SIZE_RANGE.max}
      onChange={setSize}
    />
  );
};
