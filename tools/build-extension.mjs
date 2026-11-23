#!/usr/bin/env node
// Generates VS Code color themes from the T3 Code themes in themes/<id>/theme.json.
// T3 Code imports Open VSX extensions by reading contributes.themes, so a publishable
// package needs standard VS Code theme files. Custom T3 CSS cannot travel through a
// VS Code theme; only the palette does.

import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const themesDir = join(root, "themes");
const extensionDir = join(root, "extension");
const outDir = join(extensionDir, "themes");
const manifestPath = join(extensionDir, "package.json");

/** T3 Code color roles mapped onto the VS Code workbench keys T3's importer reads. */
function workbenchColors(palette) {
  const role = (...names) => names.map((name) => palette[name]).find(Boolean);
  const accent = role("accent");
  const text = role("text");
  const textMuted = role("textMuted");
  const surfaceOverlay = role("surfaceOverlay");
  const border = role("border");
  const messageAction = role("messageAction") ?? accent;
  const messageActionForeground = role("messageActionForeground") ?? role("accentForeground") ?? text;

  return {
    "editor.background": role("canvas"),
    "editorPane.background": role("canvas"),
    "editor.foreground": text,
    foreground: text,
    "descriptionForeground": textMuted,
    disabledForeground: textMuted,
    "editorWidget.background": role("surfaceRaised", "surface"),
    "dropdown.background": surfaceOverlay,
    "menu.background": surfaceOverlay,
    "quickInput.background": surfaceOverlay,
    "panel.border": border,
    "editorGroup.border": border,
    contrastBorder: border,
    "input.background": role("input", "canvas"),
    "input.border": border,
    "input.placeholderForeground": role("placeholder", "textMuted"),
    "editorError.foreground": role("error"),
    errorForeground: role("errorForeground", "error"),
    "editorWarning.foreground": role("warning"),
    "list.activeSelectionBackground": role("sidebarRowSelected", "accentSurface"),
    "list.hoverBackground": role("sidebarRowHover", "accentSurface"),
    "list.inactiveSelectionBackground": role("sidebarRowActive", "sidebarRowHover"),
    "textCodeBlock.background": role("codeBackground"),
    "editor.findMatchHighlightBackground": role("searchMatchBackground"),
    "editor.findMatchHighlightForeground": role("searchMatchForeground"),
    "editor.findMatchBackground": role("searchMatchActiveBackground"),
    "editor.findMatchForeground": role("searchMatchActiveForeground"),
    "sideBar.background": role("sidebar"),
    "activityBar.background": role("sidebar"),
    "sideBar.foreground": role("sidebarForeground", "text"),
    "sideBar.border": role("sidebarBorder", "border"),
    "terminal.background": role("terminalBackground", "canvas"),
    "panel.background": role("terminalBackground", "canvas"),
    "terminal.foreground": role("terminalForeground", "text"),
    "terminalCursor.foreground": role("terminalCursor", "accent"),
    "editorCursor.foreground": role("terminalCursor", "accent"),
    "terminal.selectionBackground": role("terminalSelection"),
    "editor.selectionBackground": role("terminalSelection"),
    "scrollbarSlider.background": role("terminalScrollbar"),
    focusBorder: accent,
    "textLink.foreground": accent,
    "progressBar.background": accent,
    "activityBarBadge.background": accent,
    "badge.background": accent,
    "button.background": messageAction,
    "button.foreground": messageActionForeground,
  };
}

function channel(hex, offset) {
  return parseInt(hex.slice(offset, offset + 2), 16) / 255;
}

function relativeLuminance(hex) {
  const linear = [channel(hex, 1), channel(hex, 3), channel(hex, 5)].map((value) =>
    value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(a, b) {
  const [light, dark] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** First role that stays readable on the code background; text is the last resort. */
function pickOn(background, ...colors) {
  return colors.find((color) => color && contrastRatio(color, background) >= 4.5);
}

function tokenColors(palette) {
  const background = palette.codeBackground ?? palette.canvas;
  const pick = (...colors) => pickOn(background, ...colors);
  const text = palette.text;
  const comment = pick(palette.textMuted, text);
  const string = pick(palette.warning, palette.secondaryForeground, palette.accent, palette.update, text);
  const number = pick(palette.update, palette.secondaryForeground, palette.accent, palette.warning, text);
  const keyword = pick(palette.accent, palette.secondaryForeground, palette.update, text);
  const func = pick(palette.secondaryForeground, palette.accent, palette.update, text);
  const type = pick(palette.secondaryForeground, palette.accent, palette.update, text);
  const tag = pick(palette.accent, palette.secondaryForeground, palette.update, text);
  const escape = pick(palette.warning, palette.accent, text);
  const error = pick(palette.error, text);

  return [
    { scope: ["comment", "punctuation.definition.comment"], settings: { foreground: comment, fontStyle: "italic" } },
    { scope: ["string", "string.quoted", "string.template"], settings: { foreground: string } },
    { scope: ["constant.numeric", "constant.language", "constant.character"], settings: { foreground: number } },
    { scope: ["keyword", "keyword.control", "storage.type", "storage.modifier"], settings: { foreground: keyword } },
    { scope: ["entity.name.function", "support.function", "meta.function-call"], settings: { foreground: func } },
    { scope: ["variable", "variable.other", "variable.parameter"], settings: { foreground: text } },
    { scope: ["entity.name.type", "entity.name.class", "support.type", "support.class"], settings: { foreground: type } },
    { scope: ["entity.name.tag", "entity.other.attribute-name"], settings: { foreground: tag } },
    { scope: ["constant.character.escape", "string.regexp"], settings: { foreground: escape } },
    { scope: ["invalid", "invalid.illegal"], settings: { foreground: error } },
  ];
}

function vscodeTheme({ id, label, type, palette }) {
  return {
    $schema: "vscode://schemas/color-theme",
    name: label,
    type,
    colors: workbenchColors(palette),
    tokenColors: tokenColors(palette),
  };
}

function slug(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

const ids = readdirSync(themesDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const generated = [];

for (const id of ids) {
  const themePath = join(themesDir, id, "theme.json");
  if (!existsSync(themePath)) throw new Error(`${id}: missing theme.json`);
  const theme = JSON.parse(readFileSync(themePath, "utf8"));

  const variants = [
    {
      key: "dark",
      type: "dark",
      uiTheme: "vs-dark",
      palette: { ...theme.colors, canvas: theme.canvas, accent: theme.accent },
      label: `${theme.name} Dark`,
    },
  ];
  if (theme.variants?.light) {
    variants.push({ key: "light", type: "light", uiTheme: "vs", palette: theme.variants.light, label: `${theme.name} Light` });
  }

  for (const variant of variants) {
    const file = `${id}-${variant.key}-color-theme.json`;
    writeFileSync(join(outDir, file), `${JSON.stringify(vscodeTheme({ id, label: variant.label, type: variant.type, palette: variant.palette }), null, 2)}\n`);
    generated.push({
      label: variant.label,
      uiTheme: variant.uiTheme,
      path: `./themes/${file}`,
      _id: id,
      _key: variant.key,
    });
  }
}

const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const contributed = generated.map(({ _id, _key, ...entry }) => entry);
manifest.contributes.themes = contributed;
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

for (const entry of generated) {
  if (!existsSync(join(extensionDir, entry.path))) throw new Error(`manifest references missing ${entry.path}`);
}

console.log(`generated ${generated.length} VS Code themes:`);
for (const entry of generated) console.log(`  ${entry.label}  (${entry.uiTheme})  ${entry.path}`);
