const MAX_EXPORT_IMAGE_SIZE = 800;
const EXPORT_IMAGE_QUALITY = 0.7;

export const loadImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Falha ao ler a imagem"));
    image.src = url;
  });

export const createExportImage = (image: HTMLImageElement): string => {
  const scale = Math.min(
    1,
    MAX_EXPORT_IMAGE_SIZE / Math.max(image.width, image.height),
  );
  const canvas = document.createElement("canvas");
  canvas.width = image.width * scale;
  canvas.height = image.height * scale;

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas indisponível");

  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", EXPORT_IMAGE_QUALITY);
};
