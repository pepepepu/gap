const SAMPLE_SIZE = 96;
const MIN_ALPHA = 128;
const MAX_COLORS = 5;
const MIN_SHARE = 0.01;
const MIN_DISTANCE = 0.12;
const NEIGHBOR_DISTANCE = 0.06;
const MAX_DISTANCE_WEIGHT = 0.35;
const CHROMA_WEIGHT = 4;

type Lab = [number, number, number];

interface Tone {
  red: number;
  green: number;
  blue: number;
  count: number;
}

interface Candidate {
  hex: string;
  lab: Lab;
  share: number;
}

const toLinear = (value: number) => {
  const channel = value / 255;
  return channel <= 0.04045
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4;
};

const toOklab = (red: number, green: number, blue: number): Lab => {
  const [r, g, b] = [red, green, blue].map(toLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};

const getSquaredDistance = (first: Lab, second: Lab) => {
  const lightness = first[0] - second[0];
  const greenRed = first[1] - second[1];
  const blueYellow = first[2] - second[2];
  return lightness ** 2 + greenRed ** 2 + blueYellow ** 2;
};

const toHex = (channels: number[]) =>
  `#${channels
    .map((channel) => Math.round(channel).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase()}`;

const samplePixels = (source: HTMLCanvasElement): Uint8ClampedArray | null => {
  const scale = Math.min(
    1,
    SAMPLE_SIZE / Math.max(source.width, source.height),
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));

  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;

  context.imageSmoothingQuality = "high";
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return context.getImageData(0, 0, canvas.width, canvas.height).data;
};

const groupTones = (pixels: Uint8ClampedArray): Tone[] => {
  const tones = new Map<number, Tone>();

  for (let index = 0; index < pixels.length; index += 4) {
    if (pixels[index + 3] < MIN_ALPHA) continue;

    const red = pixels[index];
    const green = pixels[index + 1];
    const blue = pixels[index + 2];
    const key = ((red >> 4) << 8) | ((green >> 4) << 4) | (blue >> 4);
    const tone = tones.get(key) ?? { red: 0, green: 0, blue: 0, count: 0 };

    tone.red += red;
    tone.green += green;
    tone.blue += blue;
    tone.count += 1;
    tones.set(key, tone);
  }

  return [...tones.values()];
};

const createCandidates = (tones: Tone[]): Candidate[] => {
  const total = tones.reduce((sum, tone) => sum + tone.count, 0);
  const maxDistance = NEIGHBOR_DISTANCE ** 2;
  const averages = tones.map(({ red, green, blue, count }) => {
    const channels = [red / count, green / count, blue / count];
    return {
      hex: toHex(channels),
      lab: toOklab(channels[0], channels[1], channels[2]),
      count,
    };
  });

  return averages
    .map((average) => {
      let count = 0;
      let main = average;

      for (const other of averages) {
        if (getSquaredDistance(average.lab, other.lab) > maxDistance) continue;
        count += other.count;
        if (other.count > main.count) main = other;
      }

      return { hex: main.hex, lab: main.lab, share: count / total };
    })
    .filter(({ share }) => share >= MIN_SHARE);
};

const pickColors = (
  candidates: Candidate[],
  initial: Candidate[] = [],
): string[] => {
  const picked = [...initial];

  const getScore = ({ lab, share }: Candidate) => {
    if (picked.length === 0) return share;
    const distance = Math.sqrt(
      Math.min(...picked.map((color) => getSquaredDistance(lab, color.lab))),
    );
    if (distance < MIN_DISTANCE) return 0;

    const chroma = Math.hypot(lab[1], lab[2]);
    return (
      Math.sqrt(share) *
      (1 + chroma * CHROMA_WEIGHT) *
      Math.min(distance, MAX_DISTANCE_WEIGHT)
    );
  };

  while (picked.length < MAX_COLORS) {
    let best: Candidate | null = null;
    let bestScore = 0;

    for (const candidate of candidates) {
      const score = getScore(candidate);
      if (score > bestScore) {
        best = candidate;
        bestScore = score;
      }
    }

    if (!best) break;
    picked.push(best);
  }

  return picked.map(({ hex }) => hex);
};

export const extractColors = (source: HTMLCanvasElement): string[] => {
  const pixels = samplePixels(source);
  return pixels ? pickColors(createCandidates(groupTones(pixels))) : [];
};

const findMainColor = (candidates: Candidate[]): Candidate | null => {
  let main: Candidate | null = null;
  let bestScore = 0;
  for (const candidate of candidates) {
    const { lab, share } = candidate;
    const chroma = Math.hypot(lab[1], lab[2]);
    const score = Math.sqrt(share) * (0.08 + chroma);
    if (score > bestScore) {
      main = candidate;
      bestScore = score;
    }
  }
  return main;
};

export const extractMainColor = (source: HTMLCanvasElement): string | null => {
  const pixels = samplePixels(source);
  if (!pixels) return null;
  return findMainColor(createCandidates(groupTones(pixels)))?.hex ?? null;
};

export const createPalette = (pixels: Uint8ClampedArray): string[] => {
  const candidates = createCandidates(groupTones(pixels));
  const main = findMainColor(candidates);
  return main ? pickColors(candidates, [main]) : [];
};

export const extractPalette = (source: HTMLCanvasElement): string[] => {
  const pixels = samplePixels(source);
  return pixels ? createPalette(pixels) : [];
};

export const getAverageColor = (source: HTMLCanvasElement): string | null => {
  const pixels = samplePixels(source);
  if (!pixels) return null;

  const totals = [0, 0, 0];
  let count = 0;
  for (let index = 0; index < pixels.length; index += 4) {
    if (pixels[index + 3] < MIN_ALPHA) continue;
    totals.forEach((_, channel) => {
      totals[channel] += pixels[index + channel];
    });
    count += 1;
  }
  return count > 0 ? toHex(totals.map((total) => total / count)) : null;
};
