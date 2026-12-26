import { theme } from "../styles/theme";
import { CURATED_SWATCHES, type SwatchGroup } from "./cores";
import { GALLERY_MODE, LIVE_MODE, RETROSPECTIVE_MODE } from "./modos";
import type { SelectionOption } from "./opcoes";
import type { GapSymbol, Pace } from "./retrospectiva";

export const SYMBOL_OPTIONS: SelectionOption<GapSymbol>[] = [
  { label: "Colchetes", value: "[]", symbolText: "[ ]" },
  { label: "Chaves", value: "{}", symbolText: "{ }" },
  { label: "Asteriscos", value: "**", symbolText: "* *" },
  { label: "Parênteses", value: "()", symbolText: "( )" },
  { label: "Ângulos", value: "<>", symbolText: "< >" },
  { label: "Barras", value: "//", symbolText: "/ /" },
];

export const PACE_OPTIONS: SelectionOption<Pace>[] = [
  { label: "Rápido", value: "rapido" },
  { label: "Médio", value: "medio" },
  { label: "Lento", value: "lento" },
];

export const CAPTION_OPTIONS: SelectionOption<"visivel" | "oculta">[] = [
  { label: "Mostrar", value: "visivel" },
  { label: "Ocultar", value: "oculta" },
];

const REPLACED_COLORS: Record<string, { name: string; value: string }> = {
  [theme.colors.surface]: { name: "Branco", value: "#FFFFFF" },
  [theme.colors.red]: { name: "Vermelho", value: LIVE_MODE.color },
  [theme.colors.green]: { name: "Verde", value: GALLERY_MODE.color },
  [theme.colors.blue]: { name: "Azul", value: RETROSPECTIVE_MODE.color },
};

export const PAPER_SWATCHES: SwatchGroup = {
  id: "papeis",
  label: "Papéis",
  colors: CURATED_SWATCHES.colors.map(
    (color) => REPLACED_COLORS[color.value] ?? color,
  ),
};
