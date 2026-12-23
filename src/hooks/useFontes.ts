import { useEffect, useState } from "react";
import {
  getFont,
  PLACEHOLDER_FONT_WEIGHT,
  TEXT_FONT_WEIGHT,
} from "../render/desenho";

const FONT_TIMEOUT = 3000;

const FONTS = [
  getFont(TEXT_FONT_WEIGHT, 16),
  getFont(PLACEHOLDER_FONT_WEIGHT, 16),
];

const loadFonts = (text?: string) =>
  Promise.allSettled(FONTS.map((font) => document.fonts.load(font, text)));

export const useFontes = (text: string) => {
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const refresh = () => setVersion((current) => current + 1);
    const timeout = setTimeout(refresh, FONT_TIMEOUT);

    void loadFonts().then(() => {
      clearTimeout(timeout);
      refresh();
    });
    document.fonts.addEventListener("loadingdone", refresh);

    return () => {
      clearTimeout(timeout);
      document.fonts.removeEventListener("loadingdone", refresh);
    };
  }, []);

  useEffect(() => {
    if (text) void loadFonts(text);
  }, [text]);

  return version;
};
