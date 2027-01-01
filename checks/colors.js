// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: The Form 31 Authors

// readColors returns each color of a style sheet of tokens as its light and
// its dark value.
export function readColors(css) {
  const colors = {};
  const line = /--form31-color-([\w-]+):\s*(?:light-dark\((#[0-9A-F]{6}), (#[0-9A-F]{6})\)|(#[0-9A-F]{6}));/gi;
  for (const [, name, light, dark, both] of css.matchAll(line)) {
    colors[name] = [light ?? both, dark ?? both];
  }
  return colors;
}

// contrast returns the contrast ratio of two colors as WCAG 2 defines it.
export function contrast(a, b) {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const c = parseInt(hex.slice(at, at + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
