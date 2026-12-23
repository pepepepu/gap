import type { FontId } from "../constants/composicao";
import { getArtFont, PLACEHOLDER_FONT } from "./desenho";

const FONT_TIMEOUT = 3000;

export const loadFonts = async (
  fontId: FontId,
  text?: string,
): Promise<void> => {
  const fonts = [getArtFont(fontId, 16), PLACEHOLDER_FONT];
  let timeout: ReturnType<typeof setTimeout> | undefined;

  await Promise.race([
    Promise.allSettled(fonts.map((font) => document.fonts.load(font, text))),
    new Promise((resolve) => {
      timeout = setTimeout(resolve, FONT_TIMEOUT);
    }),
  ]);
  clearTimeout(timeout);
};
