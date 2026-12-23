import type { FontId } from "./composicao";

interface FontDefinition {
  family: string;
  weight: number;
}

export const FONTS: Record<FontId, FontDefinition> = {
  mono: { family: '"Google Sans Code", monospace', weight: 300 },
  serif: { family: '"Instrument Serif", serif', weight: 400 },
  sans: { family: '"Plus Jakarta Sans", sans-serif', weight: 400 },
  condensada: { family: '"Oswald", sans-serif', weight: 400 },
};
