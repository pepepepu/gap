import { toPng } from "html-to-image";

const TRANSITION_DELAY = 700;

const CAPTURE_OPTIONS = {
  pixelRatio: 3,
  skipFonts: false,
  style: {
    transform: "scale(1)",
    transformOrigin: "top left",
  },
};

const wait = (duration: number) =>
  new Promise((resolve) => setTimeout(resolve, duration));

export const captureArt = async (elementId: string): Promise<string> => {
  await wait(TRANSITION_DELAY);

  const node = document.getElementById(elementId);
  if (!node) throw new Error("Área de exportação não encontrada");

  const images = Array.from(node.querySelectorAll("img"));
  await Promise.all(images.map((image) => image.decode()));

  await toPng(node, CAPTURE_OPTIONS).catch(() => undefined);
  return toPng(node, CAPTURE_OPTIONS);
};

export const downloadImage = (url: string, fileName: string) => {
  const link = document.createElement("a");
  link.download = fileName;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  link.remove();
};

export const isIOS = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
