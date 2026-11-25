#!/usr/bin/env node
// Generates VS Code color themes from the neutral palettes in source/<id>/palette.json.
// T3 Code imports Open VSX extensions by reading contributes.themes, so a publishable
// package needs standard VS Code theme files. Custom CSS cannot travel through a
// VS Code theme; only the palette does.

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pickOn } from "./lib/color.mjs";
import { loadSource, targetsDir, themeIds, themeVariants } from "./lib/themes.mjs";

const extensionDir = join(targetsDir, "vscode");
const outDir = join(extensionDir, "themes");
const manifestPath = join(extensionDir, "package.json");

/** Palette roles mapped onto the VS Code workbench keys T3's importer reads. */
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

function vscodeTheme({ label, type, palette }) {
  return {
    $schema: "vscode://schemas/color-theme",
    name: label,
    type,
    colors: workbenchColors(palette),
    tokenColors: tokenColors(palette),
  };
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const generated = [];

for (const id of themeIds()) {
  const { palette } = loadSource(id);

  for (const variant of themeVariants(id, palette)) {
    const label = `${palette.name} ${variant.type === "dark" ? "Dark" : "Light"}`;
    const file = `${id}-${variant.type}-color-theme.json`;
    const uiTheme = variant.type === "dark" ? "vs-dark" : "vs";
    writeFileSync(join(outDir, file), `${JSON.stringify(vscodeTheme({ label, type: variant.type, palette: variant.palette }), null, 2)}\n`);
    generated.push({ label, uiTheme, path: `./themes/${file}`, file });
  }
}

const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
manifest.contributes.themes = generated.map(({ file, ...entry }) => entry);
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

for (const entry of generated) {
  if (!existsSync(join(extensionDir, entry.path))) throw new Error(`manifest references missing ${entry.path}`);
}

console.log(`generated ${generated.length} VS Code themes in targets/vscode/themes:`);
for (const entry of generated) console.log(`  ${entry.label}  (${entry.uiTheme})  ${entry.path}`);
