#!/usr/bin/env node
// Generates targets/ghostty/<variant-id>, extensionless Ghostty theme files
// ready to copy or symlink into ~/.config/ghostty/themes/.

import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ghosttyTheme, loadSource, targetsDir, themeIds, themeVariants } from "./lib/themes.mjs";

const outDir = join(targetsDir, "ghostty");

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const generated = [];

for (const id of themeIds()) {
  const { palette } = loadSource(id);

  for (const variant of themeVariants(id, palette)) {
    const file = variant.id;
    writeFileSync(join(outDir, file), ghosttyTheme(id, palette.name, variant));
    generated.push({ name: `${palette.name} ${variant.type === "dark" ? "Dark" : "Light"}`, file });
  }
}

console.log(`generated ${generated.length} Ghostty themes in targets/ghostty:`);
for (const theme of generated) console.log(`  ${theme.name}  targets/ghostty/${theme.file}`);
