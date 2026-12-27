const MAX_PREVIEW_SIZE = 2000;
const MAX_EXPORT_SIZE = 4096;
const MAX_CANVAS_AREA = 16000000;
const MAX_BITMAP_AREA = 25000000;

const loadImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Falha ao ler a imagem"));
    image.src = url;
  });

const resizeImage = (
  image: HTMLImageElement | HTMLCanvasElement | ImageBitmap,
  maxSize: number,
): HTMLCanvasElement => {
  const scale = Math.min(
    1,
    maxSize / Math.max(image.width, image.height),
    Math.sqrt(MAX_CANVAS_AREA / (image.width * image.height)),
  );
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

export const releaseCanvas = (canvas: HTMLCanvasElement) => {
  canvas.width = 0;
  canvas.height = 0;
};

const createSource = async (file: Blob, maxSize: number) => {
  const url = URL.createObjectURL(file);
  try {
    return resizeImage(await loadImage(url), maxSize);
  } finally {
    URL.revokeObjectURL(url);
  }
};

export const copyFile = async (file: File) =>
  new Blob([await file.arrayBuffer()], { type: file.type });

export const createPreviewSource = (file: Blob) =>
  createSource(file, MAX_PREVIEW_SIZE);

export const createExportSource = (file: Blob) =>
  createSource(file, MAX_EXPORT_SIZE);

export const copyFrame = (frame: HTMLCanvasElement) =>
  resizeImage(frame, MAX_EXPORT_SIZE);

const createBitmapSource = async (file: Blob, maxSize: number) => {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  try {
    return resizeImage(bitmap, maxSize);
  } finally {
    bitmap.close();
  }
};

export const createPhotoSource = async (file: Blob, maxSize: number) => {
  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    const isLarge = image.width * image.height > MAX_BITMAP_AREA;
    if (isLarge || typeof createImageBitmap !== "function") {
      return resizeImage(image, maxSize);
    }
    try {
      return await createBitmapSource(file, maxSize);
    } catch {
      return resizeImage(image, maxSize);
    }
  } finally {
    URL.revokeObjectURL(url);
  }
};
