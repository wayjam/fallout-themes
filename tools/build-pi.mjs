#!/usr/bin/env node
// Generates targets/pi/<variant-id>.json, pi coding agent theme files ready
// to copy or symlink into ~/.pi/agent/themes/ or .pi/themes/.

import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadSource, piTheme, targetsDir, themeIds, themeVariants } from "./lib/themes.mjs";

const outDir = join(targetsDir, "pi");

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const generated = [];

for (const id of themeIds()) {
  const { palette } = loadSource(id);

  for (const variant of themeVariants(id, palette)) {
    const file = `${variant.id}.json`;
    writeFileSync(join(outDir, file), `${JSON.stringify(piTheme(id, palette.name, variant), null, 2)}\n`);
    generated.push({ name: `${palette.name} ${variant.type === "dark" ? "Dark" : "Light"}`, file });
  }
}

console.log(`generated ${generated.length} pi themes in targets/pi:`);
for (const theme of generated) console.log(`  ${theme.name}  targets/pi/${theme.file}`);
