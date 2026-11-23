#!/usr/bin/env node
// Validates themes/<id>/theme.json against the rules the installed T3 Code server
// (0.1.11) applies when it publishes ~/.t3/userdata/themes/<id>.json.
// Source of truth: packages/shared theme schema + src/environmentTheme.ts in
// the app bundle. T3 Code silently drops a file that breaks these rules.

import { readFileSync, readdirSync, statSync, lstatSync } from "node:fs";
import { join, basename } from "node:path";

const THEMES_DIR = new URL("../themes/", import.meta.url).pathname;
const FILE = "theme.json";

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

function validateTheme(id, file) {
  const errors = [];
  const warnings = [];

  if (!THEME_ID.test(id)) {
    errors.push(`id "${id}": use lowercase letters, digits and hyphens, at most 48 characters`);
  } else if (RESERVED_THEME_IDS.has(id)) {
    errors.push(`id "${id}": reserved or built-in; T3 Code will not publish it`);
  }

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
    const path = join(THEMES_DIR, `${id}.${extension}`);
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

const entries = readdirSync(THEMES_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

let failed = 0;
let totalBytes = 0;

if (entries.length > MAX_THEME_FILES) {
  console.error(`FAIL  ${entries.length} themes: at most ${MAX_THEME_FILES} files are published`);
  failed += 1;
}

for (const id of entries) {
  const themePath = join(THEMES_DIR, id, FILE);
  let raw;
  try {
    raw = readFileSync(themePath, "utf8");
  } catch {
    console.error(`FAIL  ${id}: missing ${FILE}`);
    failed += 1;
    continue;
  }

  const bytes = Buffer.byteLength(raw);
  totalBytes += bytes;
  if (bytes > MAX_THEME_FILE_BYTES) {
    console.error(`FAIL  ${id}: ${bytes} bytes, limit ${MAX_THEME_FILE_BYTES}`);
    failed += 1;
    continue;
  }

  let file;
  try {
    file = JSON.parse(raw);
  } catch (error) {
    console.error(`FAIL  ${id}: invalid JSON (${error.message})`);
    failed += 1;
    continue;
  }

  const { errors, warnings } = validateTheme(id, file);
  const background = findBackground(id);
  if (background?.problem) errors.push(`background ${basename(background.path)} ${background.problem}`);

  for (const warning of warnings) console.warn(`WARN  ${id}: ${warning}`);

  if (errors.length > 0) {
    failed += 1;
    console.error(`FAIL  ${id}`);
    for (const error of errors) console.error(`        ${error}`);
    continue;
  }

  console.log(
    `PASS  ${id}  "${file.name}"  ${bytes.toLocaleString()} B  appearance=${file.appearance}` +
      `  css=${file.css === undefined ? 0 : Array.from(file.css).length.toLocaleString()} chars` +
      (background?.bytes ? `  background=${background.bytes.toLocaleString()} B` : ""),
  );
}

if (totalBytes > MAX_THEME_TOTAL_BYTES) {
  console.error(`FAIL  all themes: ${totalBytes} bytes total, limit ${MAX_THEME_TOTAL_BYTES}`);
  failed += 1;
}

if (entries.length === 0) {
  console.error("FAIL  no themes found under themes/");
  failed += 1;
}

if (failed > 0) {
  console.error(`\n${failed} problem(s). T3 Code would silently drop the failing themes.`);
  process.exit(1);
}

console.log(`\n${entries.length} theme(s) valid.`);
