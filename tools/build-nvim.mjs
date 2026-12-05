#!/usr/bin/env node
// Generates targets/nvim/colors/<variant-id>.lua, self-contained Neovim
// colorschemes ready to use via runtimepath or ~/.config/nvim/colors/.

import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadSource, nvimTheme, targetsDir, themeIds, themeVariants } from "./lib/themes.mjs";

const outDir = join(targetsDir, "nvim", "colors");

rmSync(join(targetsDir, "nvim"), { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const generated = [];

for (const id of themeIds()) {
  const { palette } = loadSource(id);

  for (const variant of themeVariants(id, palette)) {
    const file = `${variant.id}.lua`;
    writeFileSync(join(outDir, file), nvimTheme(id, palette.name, variant));
    generated.push({ name: `${palette.name} ${variant.type === "dark" ? "Dark" : "Light"}`, file });
  }
}

console.log(`generated ${generated.length} Neovim colorschemes in targets/nvim/colors:`);
for (const theme of generated) console.log(`  ${theme.name}  targets/nvim/colors/${theme.file}`);
