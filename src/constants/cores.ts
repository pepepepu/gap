import { theme } from "../styles/theme";

export interface ColorSwatch {
  name: string;
  value: string;
}

export interface SwatchGroup {
  id: string;
  label: string;
  colors: ColorSwatch[];
}

const { colors } = theme;

export const CURATED_SWATCHES: SwatchGroup = {
  id: "curadas",
  label: "Amostras",
  colors: [
    { name: "Papel claro", value: colors.surface },
    { name: "Off-white", value: colors.background },
    { name: "Creme", value: "#EADFC8" },
    { name: "Pedra", value: colors.border },
    { name: "Kraft", value: "#C4A27A" },
    { name: "Cinza", value: colors.muted },
    { name: "Grafite", value: colors.ink },
    { name: "Azul-noite", value: "#1B2A41" },
    { name: "Musgo", value: "#3F4A34" },
    { name: "Terracota", value: "#B5482E" },
    { name: "Ciano", value: colors.cyan },
    { name: "Magenta", value: colors.magenta },
    { name: "Amarelo", value: colors.yellow },
    { name: "Vermelho", value: colors.red },
    { name: "Verde", value: colors.green },
    { name: "Azul", value: colors.blue },
  ],
};

export const createPhotoSwatches = (photoColors: string[]): SwatchGroup => ({
  id: "foto",
  label: "Da foto",
  colors: photoColors.map((value, index) => ({
    name: `Cor ${index + 1} da foto`,
    value,
  })),
});
