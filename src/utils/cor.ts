import { theme } from "../styles/theme";

export const cleanHex = (value: string) => value.trim().replace(/^#/, "");

export const isPartialHex = (value: string) =>
  /^[0-9a-f]{0,6}$/i.test(cleanHex(value));

export const parseHex = (value: string): string | null => {
  const digits = cleanHex(value).toUpperCase();
  if (/^[0-9A-F]{6}$/.test(digits)) return `#${digits}`;
  if (/^[0-9A-F]{3}$/.test(digits)) return `#${digits.replace(/./g, "$&$&")}`;
  return null;
};

export const getChannels = (hex: string) =>
  [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));

export const getLuminance = (hex: string) => {
  const [red, green, blue] = getChannels(hex).map((value) => {
    const channel = value / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

export const getContrast = (first: string, second: string) => {
  const [dark, light] = [getLuminance(first), getLuminance(second)].sort(
    (a, b) => a - b,
  );
  return (light + 0.05) / (dark + 0.05);
};

export const getReadableColor = (background: string) => {
  const { ink, surface } = theme.colors;
  return getContrast(background, ink) >= getContrast(background, surface)
    ? ink
    : surface;
};

export const mixColors = (from: string, to: string, amount: number) => {
  const target = getChannels(to);
  return `#${getChannels(from)
    .map((channel, index) =>
      Math.round(channel + (target[index] - channel) * amount)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")
    .toUpperCase()}`;
};
