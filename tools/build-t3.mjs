#!/usr/bin/env node
// Generates targets/t3/<id>.json, the theme files T3 Code reads from
// ~/.t3/userdata/themes/. The neutral palette supplies the colors and the
// effects.css beside it supplies the custom CSS.

import { copyFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadSource, sourceDir, t3Theme, targetsDir, themeIds } from "./lib/themes.mjs";

const BACKGROUND_EXTENSIONS = ["webp", "png", "jpg", "jpeg"];
const outDir = join(targetsDir, "t3");

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const generated = [];

for (const id of themeIds()) {
  const { palette, css } = loadSource(id);
  writeFileSync(join(outDir, `${id}.json`), `${JSON.stringify(t3Theme(palette, css), null, 2)}\n`);

  const background = BACKGROUND_EXTENSIONS.map((extension) => join(sourceDir, id, `${id}.${extension}`)).find(existsSync);
  if (background) copyFileSync(background, join(outDir, `${id}.${background.split(".").pop()}`));

  generated.push({ id, name: palette.name });
}

console.log(`generated ${generated.length} T3 Code themes in targets/t3:`);
for (const theme of generated) console.log(`  ${theme.name}  targets/t3/${theme.id}.json`);
