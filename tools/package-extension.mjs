#!/usr/bin/env node
// Packages extension/ as a VSIX for Open VSX. Run tools/build-extension.mjs first.

import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const extensionDir = join(root, "extension");
const distDir = join(root, "dist");
const manifest = JSON.parse(readFileSync(join(extensionDir, "package.json"), "utf8"));
const out = join(distDir, `${manifest.publisher}.${manifest.name}-${manifest.version}.vsix`);

rmSync(distDir, { recursive: true, force: true });
mkdirSync(distDir, { recursive: true });

execFileSync(
  "npx",
  ["--yes", "@vscode/vsce", "package", "--no-dependencies", "--out", `../dist/${manifest.publisher}.${manifest.name}-${manifest.version}.vsix`],
  { cwd: extensionDir, stdio: "inherit" },
);

console.log(out);
