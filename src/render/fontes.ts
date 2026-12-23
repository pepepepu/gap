import { getFont, PLACEHOLDER_FONT_WEIGHT, TEXT_FONT_WEIGHT } from "./desenho";

const FONT_TIMEOUT = 3000;

const FONTS = [
  getFont(TEXT_FONT_WEIGHT, 16),
  getFont(PLACEHOLDER_FONT_WEIGHT, 16),
];

export const loadFonts = async (text?: string): Promise<void> => {
  let timeout: ReturnType<typeof setTimeout> | undefined;

  await Promise.race([
    Promise.allSettled(FONTS.map((font) => document.fonts.load(font, text))),
    new Promise((resolve) => {
      timeout = setTimeout(resolve, FONT_TIMEOUT);
    }),
  ]);
  clearTimeout(timeout);
};
