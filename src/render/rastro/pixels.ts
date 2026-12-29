export const CHANNELS = 3;

export const copyPixels = (data: Uint8ClampedArray) => {
  const pixels = new Uint8Array((data.length / 4) * CHANNELS);
  for (let from = 0, to = 0; from < data.length; from += 4, to += CHANNELS) {
    pixels[to] = data[from];
    pixels[to + 1] = data[from + 1];
    pixels[to + 2] = data[from + 2];
  }
  return pixels;
};

export const getPixelLuma = (pixels: Uint8Array, offset: number) =>
  (pixels[offset] * 77 + pixels[offset + 1] * 150 + pixels[offset + 2] * 29) >>
  8;

export const getLuma = (pixels: Uint8Array) => {
  const luma = new Uint8Array(pixels.length / CHANNELS);
  for (let index = 0; index < luma.length; index += 1) {
    luma[index] = getPixelLuma(pixels, index * CHANNELS);
  }
  return luma;
};

export const getMedian = (values: number[]) =>
  [...values].sort((first, second) => first - second)[
    Math.floor(values.length / 2)
  ] ?? 0;
