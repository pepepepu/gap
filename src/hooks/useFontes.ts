import { useEffect, useState } from "react";
import type { FontId } from "../constants/composicao";
import { loadFonts } from "../render/fontes";

export const useFontes = (fontId: FontId, text: string) => {
  const [readyFont, setReadyFont] = useState<FontId | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let isActive = true;
    void loadFonts(fontId).then(() => {
      if (isActive) setReadyFont(fontId);
    });
    return () => {
      isActive = false;
    };
  }, [fontId]);

  useEffect(() => {
    if (text) void loadFonts(fontId, text);
  }, [fontId, text]);

  useEffect(() => {
    const refresh = () => setVersion((current) => current + 1);
    document.fonts.addEventListener("loadingdone", refresh);
    return () => document.fonts.removeEventListener("loadingdone", refresh);
  }, []);

  return { readyFont, version };
};
