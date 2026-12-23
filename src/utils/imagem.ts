const MAX_PREVIEW_IMAGE_SIZE = 2000;
const MAX_EXPORT_IMAGE_SIZE = 800;
const EXPORT_IMAGE_QUALITY = 0.7;

export const loadImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Falha ao ler a imagem"));
    image.src = url;
  });

const resizeImage = (
  image: HTMLImageElement,
  maxSize: number,
): HTMLCanvasElement => {
  const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);

  const context = canvas.getContext("2d");
  if (!context || !canvas.width || !canvas.height) {
    throw new Error("Falha ao processar a imagem");
  }

  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
};

export const createPreviewSource = (image: HTMLImageElement) =>
  resizeImage(image, MAX_PREVIEW_IMAGE_SIZE);

export const createExportImage = (image: HTMLImageElement) =>
  resizeImage(image, MAX_EXPORT_IMAGE_SIZE).toDataURL(
    "image/jpeg",
    EXPORT_IMAGE_QUALITY,
  );
