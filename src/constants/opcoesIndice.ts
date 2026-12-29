import type { IndexFormat, IndexPrefix, IndexSymbolMode } from "./indice";
import type { SelectionOption } from "./opcoes";

export const INDEX_FORMAT_OPTIONS: SelectionOption<IndexFormat>[] = [
  { label: "9:16", name: "9:16, Story", value: "9:16" },
  { label: "4:5", name: "4:5, Feed", value: "4:5" },
];

export const PREFIX_OPTIONS: SelectionOption<IndexPrefix>[] = [
  { label: "01..", name: "Numérico, 01 a 12", value: "numerico" },
  { label: "JAN..", name: "Meses, JAN a DEZ", value: "meses" },
  { label: "Nenhum", value: "nenhum" },
];

export const INDEX_SYMBOL_MODE_OPTIONS: SelectionOption<IndexSymbolMode>[] = [
  { label: "Fixo", value: "fixo" },
  { label: "Da foto", value: "foto" },
];
