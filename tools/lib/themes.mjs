// Loads the neutral palettes in source/<id>/, the single source of truth every
// target builder reads. A palette knows nothing about a specific app; each
// target adds its own envelope (T3 theme fields, VS Code workbench keys, Paseo
// addTheme calls).

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const root = fileURLToPath(new URL("../..", import.meta.url));
export const sourceDir = join(root, "source");
export const targetsDir = join(root, "targets");
export const distDir = join(root, "dist");

export function themeIds() {
  return readdirSync(sourceDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

export function loadSource(id) {
  const dir = join(sourceDir, id);
  const path = join(dir, "palette.json");
  if (!existsSync(path)) throw new Error(`${id}: missing palette.json`);
  const palette = JSON.parse(readFileSync(path, "utf8"));
  const cssPath = join(dir, "effects.css");
  const css = existsSync(cssPath) ? readFileSync(cssPath, "utf8") : undefined;
  return { palette, css };
}

/**
 * The palettes a theme ships: its base appearance plus the optional light
 * variant. Each palette is a flat color-role map that already contains
 * canvas and accent.
 */
export function themeVariants(id, palette) {
  const baseType = palette.appearance ?? "dark";
  const variants = [{ id, type: baseType, base: true, palette: palette.colors }];
  if (palette.variants?.light) {
    variants.push({ id: `${id}-light`, type: "light", base: false, palette: palette.variants.light });
  }
  return variants;
}

/** Assembles the T3 Code theme file the app reads from its userdata themes folder. */
export function t3Theme(palette, css) {
  const theme = {
    version: 1,
    name: palette.name,
    appearance: palette.appearance,
    canvas: palette.colors.canvas,
    accent: palette.colors.accent,
    colors: palette.colors,
  };
  if (palette.variants) theme.variants = palette.variants;
  if (css !== undefined) theme.css = css;
  return theme;
}
