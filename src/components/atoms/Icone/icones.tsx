import type { ReactNode } from "react";
import {
  PiBoxArrowUpFill,
  PiBracketsCurlyFill,
  PiCaretLeft,
  PiCircle,
  PiColumns,
  PiDeviceMobile,
  PiExportFill,
  PiFrameCornersFill,
  PiImage,
  PiLayoutFill,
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
  | "voltar"
  | "fechar"
  | "mais"
  | "menos"
  | "texto"
  | "cores"
  | "formato"
  | "layout"
  | "separador"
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
  | "nenhum";

export const ICONS: Record<IconName, ReactNode> = {
  enviar: <PiBoxArrowUpFill size={24} />,
  imagem: <PiImage size={24} />,
  remover: <PiTrashFill size={24} />,
  embaralhar: <PiShuffleBold size={24} />,
  exportar: <PiExportFill size={24} />,
  voltar: <PiCaretLeft size={24} />,
  fechar: <PiXBold size={24} />,
  mais: <PiPlusBold size={24} />,
  menos: <PiMinusBold size={24} />,
  texto: <PiTextAaFill size={24} />,
  cores: <PiPaletteFill size={24} />,
  formato: <PiFrameCornersFill size={24} />,
  layout: <PiLayoutFill size={24} />,
  separador: <PiBracketsCurlyFill size={24} />,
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
};
