import type { ReactNode } from "react";
import {
  PiArrowCounterClockwiseBold,
  PiArrowLeftBold,
  PiArrowsLeftRightBold,
  PiBoxArrowUpFill,
  PiCameraFill,
  PiCameraRotateFill,
  PiCheckBold,
  PiCircle,
  PiColumns,
  PiDeviceMobile,
  PiExportFill,
  PiFrameCornersFill,
  PiImage,
  PiDownloadSimpleBold,
  PiImageFill,
  PiMoonFill,
  PiSunFill,
  PiBoundingBoxFill,
  PiStarFill,
  PiBracketsCurlyBold,
  PiSubtitlesSlashFill,
  PiSubtitlesFill,
  PiSlidersHorizontalBold,
  PiHourglassHighFill,
  PiHourglassMediumFill,
  PiHourglassLowFill,
  PiSkipForwardFill,
  PiArrowRightBold,
  PiHourglassFill,
  PiGaugeFill,
  PiLightningFill,
  PiPaintBucketFill,
  PiPulseBold,
  PiStairsBold,
  PiTable,
  PiDotsNineBold,
  PiDotsSixBold,
  PiArrowsInBold,
  PiGridNineFill,
  PiLayoutFill,
  PiPauseFill,
  PiPlayFill,
  PiTimerFill,
  PiImagesFill,
  PiMinusBold,
  PiPaletteFill,
  PiPlusBold,
  PiProhibit,
  PiSelection,
  PiSparkle,
  PiSticker,
  PiSquareFill,
  PiSwatchesFill,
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
  | "rolar"
  | "limpo"
  | "tracejado"
  | "adesivo"
  | "estilo"
  | "efeitos"
  | "trocarCamera"
  | "voltar"
  | "capturar"
  | "refazer"
  | "baixar"
  | "imagemDeFundo"
  | "escuro"
  | "claro"
  | "guia"
  | "capaFinal"
  | "simbolo"
  | "duracao"
  | "ocultar"
  | "mostrar"
  | "ajustar"
  | "pausaLonga"
  | "pausaPadrao"
  | "pausaCurta"
  | "semPausa"
  | "sequencia"
  | "lento"
  | "medio"
  | "rapido"
  | "corFixa"
  | "pulso"
  | "cascata"
  | "dozeVaos"
  | "noveVaos"
  | "seisVaos"
  | "compacto"
  | "multiplosVaos"
  | "vaoUnico"
  | "modelo"
  | "pausar"
  | "reproduzir"
  | "ritmo"
  | "fotos";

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
  limpo: <PiSquareFill size={24} />,
  tracejado: <PiSelection size={24} />,
  adesivo: <PiSticker size={24} />,
  estilo: <PiSwatchesFill size={24} />,
  efeitos: <PiSparkle size={24} />,
  trocarCamera: <PiCameraRotateFill size={24} />,
  voltar: <PiArrowLeftBold size={24} />,
  capturar: <PiCameraFill size={24} />,
  fotos: <PiImagesFill size={24} />,
  ritmo: <PiTimerFill size={24} />,
  reproduzir: <PiPlayFill size={24} />,
  pausar: <PiPauseFill size={24} />,
  modelo: <PiLayoutFill size={24} />,
  vaoUnico: <PiSquareFill size={24} />,
  multiplosVaos: <PiGridNineFill size={24} />,
  compacto: <PiArrowsInBold size={24} />,
  seisVaos: <PiDotsSixBold size={24} />,
  noveVaos: <PiDotsNineBold size={24} />,
  dozeVaos: <PiTable size={24} />,
  cascata: <PiStairsBold size={24} />,
  pulso: <PiPulseBold size={24} />,
  corFixa: <PiPaintBucketFill size={24} />,
  rapido: <PiLightningFill size={24} />,
  medio: <PiGaugeFill size={24} />,
  lento: <PiHourglassFill size={24} />,
  sequencia: <PiArrowRightBold size={24} />,
  semPausa: <PiSkipForwardFill size={24} />,
  pausaCurta: <PiHourglassLowFill size={24} />,
  pausaPadrao: <PiHourglassMediumFill size={24} />,
  pausaLonga: <PiHourglassHighFill size={24} />,
  ajustar: <PiSlidersHorizontalBold size={24} />,
  mostrar: <PiSubtitlesFill size={24} />,
  ocultar: <PiSubtitlesSlashFill size={24} />,
  duracao: <PiTimerFill size={24} />,
  simbolo: <PiBracketsCurlyBold size={24} />,
  capaFinal: <PiStarFill size={24} />,
  guia: <PiBoundingBoxFill size={24} />,
  claro: <PiSunFill size={24} />,
  escuro: <PiMoonFill size={24} />,
  imagemDeFundo: <PiImageFill size={24} />,
  baixar: <PiDownloadSimpleBold size={24} />,
  refazer: <PiArrowCounterClockwiseBold size={24} />,
};
