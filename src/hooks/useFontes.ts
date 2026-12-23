import { useEffect, useState } from "react";
import { loadFonts } from "../render/fontes";

export const useFontes = (text: string) => {
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let isActive = true;
    const refresh = () => {
      if (isActive) setVersion((current) => current + 1);
    };

    void loadFonts().then(refresh);
    document.fonts.addEventListener("loadingdone", refresh);

    return () => {
      isActive = false;
      document.fonts.removeEventListener("loadingdone", refresh);
    };
  }, []);

  useEffect(() => {
    if (text) void loadFonts(text);
  }, [text]);

  return version;
};
