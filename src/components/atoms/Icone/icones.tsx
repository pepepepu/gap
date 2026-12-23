import type { ReactNode } from "react";
import {
  PiArrowsLeftRightBold,
  PiBoxArrowUpFill,
  PiCheckBold,
  PiCircle,
  PiColumns,
  PiDeviceMobile,
  PiExportFill,
  PiFrameCornersFill,
  PiImage,
  PiMinusBold,
  PiPaletteFill,
  PiPlusBold,
  PiProhibit,
  PiRectangle,
  PiRows,
  PiScissorsFill,
  PiShuffleBold,
  PiSquare,
  PiStar,
  PiTextAa,
  PiTextAaFill,
  PiTextAlignCenter,
  PiTextAlignLeft,
  PiTextAlignRight,
  PiCaretDownBold,
  PiTrashFill,
  PiTriangle,
  PiXBold,
} from "react-icons/pi";

export type IconName =
  | "enviar"
  | "imagem"
  | "remover"
  | "embaralhar"
  | "exportar"
  | "fechar"
  | "confirmar"
  | "inverter"
  | "mais"
  | "menos"
  | "texto"
  | "cores"
  | "formato"
  | "recorte"
  | "quadrado"
  | "retrato"
  | "paisagem"
  | "vertical"
  | "horizontal"
  | "textoPrimeiro"
  | "imagemPrimeiro"
  | "circulo"
  | "triangulo"
  | "estrela"
  | "nenhum"
  | "alinharEsquerda"
  | "alinharCentro"
  | "alinharDireita"
  | "rolar";

export const ICONS: Record<IconName, ReactNode> = {
  enviar: <PiBoxArrowUpFill size={24} />,
  imagem: <PiImage size={24} />,
  remover: <PiTrashFill size={24} />,
  embaralhar: <PiShuffleBold size={24} />,
  exportar: <PiExportFill size={24} />,
  fechar: <PiXBold size={24} />,
  confirmar: <PiCheckBold size={24} />,
  inverter: <PiArrowsLeftRightBold size={24} />,
  mais: <PiPlusBold size={24} />,
  menos: <PiMinusBold size={24} />,
  texto: <PiTextAaFill size={24} />,
  cores: <PiPaletteFill size={24} />,
  formato: <PiFrameCornersFill size={24} />,
  recorte: <PiScissorsFill size={24} />,
  quadrado: <PiSquare size={24} />,
  retrato: <PiDeviceMobile size={24} />,
  paisagem: <PiRectangle size={24} />,
  vertical: <PiRows size={24} />,
  horizontal: <PiColumns size={24} />,
  textoPrimeiro: <PiTextAa size={24} />,
  imagemPrimeiro: <PiImage size={24} />,
  circulo: <PiCircle size={24} />,
  triangulo: <PiTriangle size={24} />,
  estrela: <PiStar size={24} />,
  nenhum: <PiProhibit size={24} />,
  alinharEsquerda: <PiTextAlignLeft size={24} />,
  alinharCentro: <PiTextAlignCenter size={24} />,
  alinharDireita: <PiTextAlignRight size={24} />,
  rolar: <PiCaretDownBold size={24} />,
};
