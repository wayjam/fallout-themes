#!/usr/bin/env node
// Generates targets/rex/<id>-<type>.theme, the Ghostty-style theme files Rex
// imports with Settings > Themes > Import Theme. Only the terminal palette
// travels through a theme file; Rex draws its own app chrome from it.

import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadSource, rexTheme, targetsDir, themeIds, themeVariants } from "./lib/themes.mjs";

const outDir = join(targetsDir, "rex");

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const generated = [];

for (const id of themeIds()) {
  const { palette } = loadSource(id);

  for (const variant of themeVariants(id, palette)) {
    const file = `${variant.id}.theme`;
    writeFileSync(join(outDir, file), rexTheme(id, palette.name, variant));
    generated.push({ name: `${palette.name} ${variant.type === "dark" ? "Dark" : "Light"}`, file });
  }
}

console.log(`generated ${generated.length} Rex themes in targets/rex:`);
for (const theme of generated) console.log(`  ${theme.name}  targets/rex/${theme.file}`);
