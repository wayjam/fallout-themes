#!/usr/bin/env node
// Validates the neutral palettes in source/<id>/ and the T3 Code themes they
// generate in targets/t3/. The T3 checks mirror what the installed T3 Code
// server (0.1.11) applies when it publishes ~/.t3/userdata/themes/<id>.json.
// Source of truth: packages/shared theme schema + src/environmentTheme.ts in
// the app bundle. T3 Code silently drops a file that breaks these rules.

import { readFileSync, lstatSync } from "node:fs";
import { join } from "node:path";
import {
  ghosttyTheme,
  loadSource,
  nvimTheme,
  piTheme,
  rexTheme,
  sourceDir,
  targetsDir,
  themeIds,
  t3Theme,
  themeVariants,
} from "./lib/themes.mjs";
import { HEX } from "./lib/color.mjs";

const T3_DIR = join(targetsDir, "t3");
const REX_DIR = join(targetsDir, "rex");
const GHOSTTY_DIR = join(targetsDir, "ghostty");
const NVIM_DIR = join(targetsDir, "nvim", "colors");
const PI_DIR = join(targetsDir, "pi");
const PI_REQUIRED_COLORS = [
  "accent", "border", "borderAccent", "borderMuted", "success", "error", "warning",
  "muted", "dim", "text", "thinkingText", "selectedBg", "userMessageBg", "userMessageText",
  "customMessageBg", "customMessageText", "customMessageLabel", "toolPendingBg",
  "toolSuccessBg", "toolErrorBg", "toolTitle", "toolOutput", "mdHeading", "mdLink",
  "mdLinkUrl", "mdCode", "mdCodeBlock", "mdCodeBlockBorder", "mdQuote", "mdQuoteBorder",
  "mdHr", "mdListBullet", "toolDiffAdded", "toolDiffRemoved", "toolDiffContext",
  "syntaxComment", "syntaxKeyword", "syntaxFunction", "syntaxVariable", "syntaxString",
  "syntaxNumber", "syntaxType", "syntaxOperator", "syntaxPunctuation", "thinkingOff",
  "thinkingMinimal", "thinkingLow", "thinkingMedium", "thinkingHigh", "thinkingXhigh",
  "bashMode",
];
const REX_KEYS = ["background", "foreground", "cursor-color", "cursor-text", "selection-background", "selection-foreground"];
const REX_ANSI_COLORS = 16;

const THEME_CSS_MAX_LENGTH = 100_000;
// 6 bytes per CSS character (worst-case \uXXXX escaping) plus room for colors.
const MAX_THEME_FILE_BYTES = 6 * THEME_CSS_MAX_LENGTH + 16_384; // 616,384
const MAX_THEME_TOTAL_BYTES = 2 * 1024 * 1024;
const MAX_THEME_FILES = 32;
const MAX_THEME_BACKGROUND_BYTES = 16 * 1024 * 1024;
const BACKGROUND_EXTENSIONS = ["webp", "png", "jpg", "jpeg"];

const THEME_ID = /^(?!(?:system|light|dark)$)[a-z0-9](?:[a-z0-9-]{0,47})$/;
const COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const COLOR_ROLE = /^[a-zA-Z][a-zA-Z0-9]{0,63}$/;

const BUILT_IN_THEME_IDS = ["t3-chat", "grove", "ocean", "ember", "iris"];
const RESERVED_THEME_IDS = new Set([
  "system",
  "light",
  "dark",
  ...BUILT_IN_THEME_IDS,
  "t3-chat-dark",
  "t3-grove",
  "t3-ocean",
  "t3-ember",
  "t3-iris",
  "t3-code", // mobile default; web/desktop cannot resolve it
]);

// Ported from packages/shared/src/themeCss.ts.
const FETCHES_BY_STRING = /image-set\(|\bsrc\(/i;
const URL_NOT_LOCAL = /url\((?![ \t\n\f\r]*["']?(?:data:|#))/i;
const ESCAPE = String.raw`\\(?:(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{1,5}(?![0-9a-fA-F]))(?:\r\n|[\n\r\f])?|\r\n|[^0-9a-fA-F])`;
const STRING = String.raw`"(?:${ESCAPE}|[^"\\\n\r\f])*"|'(?:${ESCAPE}|[^'\\\n\r\f])*'`;
const URL_OR_STRING = String.raw`url\((?![ \t\n\f\r]*["'])([^)]*)|url\([ \t\n\f\r]*(${STRING})|${STRING}|${ESCAPE}`;
const CSS_TOKENS = new RegExp(String.raw`\/\*[\s\S]*?\*\/|${URL_OR_STRING}`, "gi");

function withoutStrings(code, stylesheet) {
  return code.replace(CSS_TOKENS, (token, address, urlString) => {
    const url = stylesheet ? address ?? urlString : urlString;
    if (url !== undefined) {
      if (!stylesheet && url.includes("\\")) return token;
      return /^[ \t\n\f\r]*["']?(?:data:|#)/i.test(url) ? "" : "url(";
    }
    if (token.startsWith("/*")) {
      if (stylesheet) return "";
      return token.includes("\\") ? token : " ";
    }
    return /^["']/.test(token) ? "" : token;
  });
}

function cssLoadsRemoteFiles(css) {
  const code = withoutStrings(css, true);
  return /@import/i.test(code) || FETCHES_BY_STRING.test(code) || URL_NOT_LOCAL.test(code);
}

function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function checkColors(map, where, errors) {
  if (!isPlainObject(map)) {
    errors.push(`${where}: must be an object of color roles`);
    return;
  }
  for (const [role, value] of Object.entries(map)) {
    if (!COLOR_ROLE.test(role)) {
      errors.push(`${where}.${role}: invalid color role name`);
      continue;
    }
    if (typeof value !== "string" || value.trim().length === 0) {
      errors.push(`${where}.${role}: must be a non-empty string`);
      continue;
    }
    if (Array.from(value).length > 64) errors.push(`${where}.${role}: longer than 64 characters`);
    if (value.includes("var(")) errors.push(`${where}.${role}: var() is not a literal color`);
  }
}

function validateId(id, errors) {
  if (!THEME_ID.test(id)) {
    errors.push(`id "${id}": use lowercase letters, digits and hyphens, at most 48 characters`);
  } else if (RESERVED_THEME_IDS.has(id)) {
    errors.push(`id "${id}": reserved or built-in; T3 Code will not publish it`);
  }
}

/** The neutral palette source: name, appearance, a flat color map, light overrides, no app fields. */
function validatePalette(id, palette, css) {
  const errors = [];
  const warnings = [];

  validateId(id, errors);

  if (!isPlainObject(palette)) {
    errors.push("palette.json: must be a JSON object");
    return { errors, warnings };
  }

  if (typeof palette.name !== "string" || palette.name.trim().length === 0) {
    errors.push("name: required, non-empty string");
  } else if (Array.from(palette.name.trim()).length > 48) {
    errors.push("name: longer than 48 characters");
  }

  if (palette.appearance !== "light" && palette.appearance !== "dark") {
    errors.push('appearance: required, "light" or "dark"');
  }

  checkColors(palette.colors, "colors", errors);
  if (isPlainObject(palette.colors)) {
    for (const role of ["canvas", "accent"]) {
      if (!(role in palette.colors)) {
        errors.push(`colors.${role}: required; every target reads it`);
      } else if (!COLOR.test(palette.colors[role])) {
        errors.push(`colors.${role}: must be #rgb or #rrggbb`);
      }
    }
  }

  if (palette.variants !== undefined) {
    if (!isPlainObject(palette.variants)) {
      errors.push("variants: must be an object");
    } else {
      for (const key of Object.keys(palette.variants)) {
        if (key !== "light" && key !== "dark") warnings.push(`variants.${key}: unknown key`);
      }
      if (palette.variants.dark !== undefined) {
        warnings.push("variants.dark: only the T3 target keeps it; VS Code builds from colors plus variants.light");
      }
      for (const mode of ["light", "dark"]) {
        const variant = palette.variants[mode];
        if (variant === undefined) continue;
        checkColors(variant, `variants.${mode}`, errors);
        if (!isPlainObject(variant)) continue;
        for (const role of ["canvas", "accent"]) {
          if (!(role in variant)) errors.push(`variants.${mode}.${role}: required; every target reads it`);
        }
        if (isPlainObject(palette.colors)) {
          const missing = Object.keys(palette.colors).filter((role) => !(role in variant));
          const extra = Object.keys(variant).filter((role) => !(role in palette.colors));
          if (missing.length > 0) warnings.push(`variants.${mode}: missing ${missing.join(", ")}`);
          if (extra.length > 0) warnings.push(`variants.${mode}: extra ${extra.join(", ")}`);
        }
      }
    }
  }

  if (css !== undefined) {
    if (Array.from(css).length > THEME_CSS_MAX_LENGTH) {
      errors.push(`effects.css: longer than ${THEME_CSS_MAX_LENGTH} characters`);
    }
    if (cssLoadsRemoteFiles(css)) {
      errors.push("effects.css: loads a file. Remove @import, image-set(), src(), and url() that is not data: or #id");
    }
  }

  const known = new Set(["name", "appearance", "colors", "variants"]);
  for (const key of Object.keys(palette)) {
    if (!known.has(key)) warnings.push(`${key}: unknown source field`);
  }

  return { errors, warnings };
}

/** The rules T3 Code applies to a file in its userdata themes folder. */
function validateT3(id, file) {
  const errors = [];
  const warnings = [];

  validateId(id, errors);

  if (!isPlainObject(file)) {
    errors.push("file: must be a JSON object");
    return { errors, warnings };
  }

  if (file.version !== undefined && file.version !== 1) errors.push("version: must be 1 when present");

  if (typeof file.name !== "string" || file.name.trim().length === 0) {
    errors.push("name: required, non-empty string");
  } else if (Array.from(file.name.trim()).length > 48) {
    errors.push("name: longer than 48 characters");
  }

  if (file.appearance !== "light" && file.appearance !== "dark") {
    errors.push('appearance: required, "light" or "dark"');
  }

  for (const key of ["canvas", "accent"]) {
    if (file[key] !== undefined && (typeof file[key] !== "string" || !COLOR.test(file[key]))) {
      errors.push(`${key}: must be #rgb or #rrggbb`);
    }
  }

  if (file.colors !== undefined) checkColors(file.colors, "colors", errors);

  if (file.variants !== undefined) {
    if (!isPlainObject(file.variants)) {
      errors.push("variants: must be an object");
    } else {
      for (const key of Object.keys(file.variants)) {
        if (key !== "light" && key !== "dark") warnings.push(`variants.${key}: unknown key`);
      }
      for (const mode of ["light", "dark"]) {
        if (file.variants[mode] !== undefined) checkColors(file.variants[mode], `variants.${mode}`, errors);
      }
    }
  }

  if (file.css !== undefined) {
    if (typeof file.css !== "string") errors.push("css: must be a string");
    else {
      if (Array.from(file.css).length > THEME_CSS_MAX_LENGTH) {
        errors.push(`css: longer than ${THEME_CSS_MAX_LENGTH} characters`);
      }
      if (cssLoadsRemoteFiles(file.css)) {
        errors.push("css: loads a file. Remove @import, image-set(), src(), and url() that is not data: or #id");
      }
    }
  }

  const hasColors =
    (file.canvas !== undefined && file.accent !== undefined) ||
    (isPlainObject(file.colors) && Object.keys(file.colors).length > 0);
  if (!hasColors) errors.push("colors: give canvas+accent, or at least one color role");

  const known = new Set(["version", "name", "appearance", "canvas", "accent", "colors", "variants", "css"]);
  for (const key of Object.keys(file)) {
    if (!known.has(key)) warnings.push(`${key}: unknown field; T3 Code ignores it`);
  }

  return { errors, warnings };
}

function findBackground(id) {
  for (const extension of BACKGROUND_EXTENSIONS) {
    const path = join(sourceDir, id, `${id}.${extension}`);
    let info;
    try {
      info = lstatSync(path);
    } catch {
      continue;
    }
    if (info.isSymbolicLink()) return { path, problem: "is a symlink; T3 Code skips it" };
    if (!info.isFile()) continue;
    if (info.size > MAX_THEME_BACKGROUND_BYTES) {
      return { path, problem: `is larger than ${MAX_THEME_BACKGROUND_BYTES} bytes` };
    }
    return { path, bytes: info.size };
  }
  return null;
}

/**
 * The Ghostty-style theme file Rex imports. Every color is compared against a
 * fresh render, which also pins the line shape: "key = value" for the terminal
 * colors and "palette = N=color" without spaces for ANSI 0-15.
 */
function validateTerminalTheme(path, label, fresh) {
  const errors = [];
  let raw;
  try {
    raw = readFileSync(path, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    errors.push(`missing ${label}; run npm run build`);
    return errors;
  }

  if (raw !== fresh) errors.push(`${label} is stale; run npm run build`);

  const seen = new Set();
  for (const [line, text] of raw.split("\n").entries()) {
    if (text === "" || text.startsWith("#")) continue;
    const ansi = /^palette = (\d+)=(#[0-9a-fA-F]+)$/.exec(text);
    const entry = ansi ? undefined : /^([a-z-]+) = (#[0-9a-fA-F]+)$/.exec(text);
    const key = ansi ? `palette ${ansi[1]}` : entry?.[1];
    const color = ansi?.[2] ?? entry?.[2];
    if (color === undefined || !HEX.test(color)) {
      errors.push(`line ${line + 1}: expected "key = #rrggbb" or "palette = N=#rrggbb" without spaces, got "${text}"`);
    } else if (ansi ? Number(ansi[1]) >= REX_ANSI_COLORS : !REX_KEYS.includes(key)) {
      errors.push(`line ${line + 1}: ${ansi ? `palette index ${ansi[1]} is outside ANSI 0-15` : `unknown key "${key}"`}`);
    } else if (seen.has(key)) {
      errors.push(`line ${line + 1}: "${key}" repeats`);
    } else {
      seen.add(key);
    }
  }
  const missing = [...REX_KEYS, ...Array.from({ length: REX_ANSI_COLORS }, (_, index) => `palette ${index}`)];
  for (const key of missing) if (!seen.has(key)) errors.push(`missing ${key.startsWith("palette") ? `"palette = ${key.slice(8)}=..."` : `"${key}"`}`);

  return errors;
}

function validateRex(variant, fresh) {
  return validateTerminalTheme(join(REX_DIR, `${variant.id}.theme`), `targets/rex/${variant.id}.theme`, fresh);
}

function validateGhostty(variant, fresh) {
  return validateTerminalTheme(join(GHOSTTY_DIR, variant.id), `targets/ghostty/${variant.id}`, fresh);
}

function validateNvim(variant, fresh) {
  const errors = [];
  const label = `targets/nvim/colors/${variant.id}.lua`;
  const path = join(NVIM_DIR, `${variant.id}.lua`);
  let raw;
  try {
    raw = readFileSync(path, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    errors.push(`missing ${label}; run npm run build`);
    return errors;
  }
  if (raw !== fresh) errors.push(`${label} is stale; run npm run build`);
  return errors;
}

function validatePi(variant, freshObj) {
  const errors = [];
  const label = `targets/pi/${variant.id}.json`;
  const path = join(PI_DIR, `${variant.id}.json`);
  let raw;
  try {
    raw = readFileSync(path, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    errors.push(`missing ${label}; run npm run build`);
    return errors;
  }
  const expected = `${JSON.stringify(freshObj, null, 2)}\n`;
  if (raw !== expected) errors.push(`${label} is stale; run npm run build`);
  try {
    const parsed = JSON.parse(raw);
    if (parsed.name !== variant.id) errors.push(`${label}: name must match "${variant.id}"`);
    if (parsed.appearance !== variant.type) errors.push(`${label}: appearance must be "${variant.type}"`);
    for (const key of PI_REQUIRED_COLORS) {
      if (!isPlainObject(parsed.colors) || !(key in parsed.colors)) {
        errors.push(`${label}: missing required color "${key}"`);
      }
    }
  } catch (error) {
    errors.push(`${label}: invalid JSON (${error.message})`);
  }
  return errors;
}

const ids = themeIds();

let failed = 0;
let totalBytes = 0;

if (ids.length > MAX_THEME_FILES) {
  console.error(`FAIL  ${ids.length} themes: at most ${MAX_THEME_FILES} files are published`);
  failed += 1;
}

if (ids.length === 0) {
  console.error("FAIL  no palettes found under source/");
  failed += 1;
}

for (const id of ids) {
  const errors = [];
  const warnings = [];

  let palette;
  let cssSource;
  try {
    ({ palette, css: cssSource } = loadSource(id));
  } catch (error) {
    console.error(`FAIL  ${id}: ${error.message}`);
    failed += 1;
    continue;
  }

  const sourceCheck = validatePalette(id, palette, cssSource);
  errors.push(...sourceCheck.errors);
  warnings.push(...sourceCheck.warnings);

  const background = findBackground(id);
  if (background?.problem) errors.push(`background ${background.path.split(".").pop()} ${background.problem}`);

  let bytes = 0;
  let css = 0;
  try {
    const raw = readFileSync(join(T3_DIR, `${id}.json`), "utf8");
    bytes = Buffer.byteLength(raw);
    totalBytes += bytes;

    let expected;
    try {
      expected = `${JSON.stringify(t3Theme(palette, cssSource), null, 2)}\n`;
    } catch {
      expected = undefined; // the source errors above already explain why
    }
    if (expected !== undefined && raw !== expected) errors.push("targets/t3 is stale; run npm run build");

    if (bytes > MAX_THEME_FILE_BYTES) {
      errors.push(`generated file is ${bytes} bytes, limit ${MAX_THEME_FILE_BYTES}`);
    } else {
      const t3Check = validateT3(id, JSON.parse(raw));
      errors.push(...t3Check.errors);
      warnings.push(...t3Check.warnings);
      css = Array.from(cssSource ?? "").length;
    }
  } catch (error) {
    if (error.code === "ENOENT") errors.push("missing targets/t3 file; run npm run build");
    else if (error instanceof SyntaxError) errors.push(`targets/t3 file is invalid JSON (${error.message})`);
    else throw error;
  }

  for (const variant of themeVariants(id, palette)) {
    errors.push(...validateRex(variant, rexTheme(id, palette.name, variant)));
    errors.push(...validateGhostty(variant, ghosttyTheme(id, palette.name, variant)));
    errors.push(...validateNvim(variant, nvimTheme(id, palette.name, variant)));
    errors.push(...validatePi(variant, piTheme(id, palette.name, variant)));
  }

  for (const warning of warnings) console.warn(`WARN  ${id}: ${warning}`);

  if (errors.length > 0) {
    failed += 1;
    console.error(`FAIL  ${id}`);
    for (const error of errors) console.error(`        ${error}`);
    continue;
  }

  console.log(
    `PASS  ${id}  "${palette.name}"  ${bytes.toLocaleString()} B  appearance=${palette.appearance}` +
      `  colors=${Object.keys(isPlainObject(palette.colors) ? palette.colors : {}).length}` +
      `  css=${css.toLocaleString()} chars` +
      (background?.bytes ? `  background=${background.bytes.toLocaleString()} B` : ""),
  );
}

if (totalBytes > MAX_THEME_TOTAL_BYTES) {
  console.error(`FAIL  all themes: ${totalBytes} bytes total, limit ${MAX_THEME_TOTAL_BYTES}`);
  failed += 1;
}

if (failed > 0) {
  console.error(`\n${failed} problem(s). T3 Code would silently drop the failing themes.`);
  process.exit(1);
}

console.log(`\n${ids.length} theme(s) valid.`);
