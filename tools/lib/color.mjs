// Color helpers shared by the target builders.

export function channel(hex, offset) {
  return parseInt(hex.slice(offset, offset + 2), 16) / 255;
}

export function relativeLuminance(hex) {
  const linear = [channel(hex, 1), channel(hex, 3), channel(hex, 5)].map((value) =>
    value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

export function contrastRatio(a, b) {
  const [light, dark] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** First candidate that stays readable on the background; undefined when none does. */
export function pickOn(background, ...colors) {
  return colors.find((color) => color && contrastRatio(color, background) >= 4.5);
}

export const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
