#!/usr/bin/env node
// Packages targets/vscode/ as a VSIX for Open VSX. Run tools/build-vscode.mjs first.

import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { distDir, targetsDir } from "./lib/themes.mjs";

const extensionDir = join(targetsDir, "vscode");
const manifest = JSON.parse(readFileSync(join(extensionDir, "package.json"), "utf8"));
const out = join(distDir, `${manifest.publisher}.${manifest.name}-${manifest.version}.vsix`);

rmSync(distDir, { recursive: true, force: true });
mkdirSync(distDir, { recursive: true });

execFileSync(
  "npx",
  ["--yes", "@vscode/vsce", "package", "--no-dependencies", "--out", `../../dist/${manifest.publisher}.${manifest.name}-${manifest.version}.vsix`],
  { cwd: extensionDir, stdio: "inherit" },
);

console.log(out);
