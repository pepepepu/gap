const MAX_PIXEL_RATIO = 2;

interface Size {
  width: number;
  height: number;
}

export const getPreviewSize = (
  page: Size,
  container: Size,
  pixelRatio: number,
) => {
  const fit = Math.min(
    1,
    container.width / page.width,
    container.height / page.height,
  );
  const scale = Math.min(1, fit * Math.min(MAX_PIXEL_RATIO, pixelRatio));
  return {
    width: page.width * fit,
    height: page.height * fit,
    pixelWidth: Math.max(1, Math.round(page.width * scale)),
    pixelHeight: Math.max(1, Math.round(page.height * scale)),
  };
};

export const fitPreview = (
  canvas: HTMLCanvasElement,
  page: Size,
  container: Size,
) => {
  if (container.width <= 0 || container.height <= 0) return;
  const { width, height, pixelWidth, pixelHeight } = getPreviewSize(
    page,
    container,
    window.devicePixelRatio,
  );
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  const cssWidth = `${width}px`;
  if (canvas.style.width !== cssWidth) {
    canvas.style.width = cssWidth;
    canvas.style.height = `${height}px`;
  }
};
