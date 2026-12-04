// Fallout: Wasteland Pip-Boy. The dark variant is a RobCo terminal: phosphor on black,
// CRT scanlines, chamfered armor plate and hazard striping. The light variant is a
// pre-war Mojave field survey: olive ink, ochre brass, parchment.
import type { ChromeTheme } from "./chrome";
import {
  ASSISTANT_MSG,
  BLOCKQUOTE,
  CODE_BLOCK,
  HEADER,
  INLINE_CODE,
  MAIN_WINDOW,
  MENU_ITEM,
  PLAN_CARD,
  POPUPS,
  SIDEBARS,
  TAB,
  TOAST,
  TOOLBARS,
  TOOL_BADGE,
  TOOL_GROUP,
  USER_MSG,
  WORKING_DOT,
} from "./selectors";

const MONO = `"Share Tech Mono", "VT323", "IBM Plex Mono", ui-monospace, monospace`;
// The light variant is a field report, not a terminal. A monospace face at body size
// washes out on parchment, so prose uses a serif and only the captions stay mono.
const SERIF = `"Iowan Old Style", Palatino, "Palatino Linotype", Georgia, serif`;
// 7x7 chamfered plate: phosphor edge, dark bevel, clipped corner.
const PLATE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='7' height='7' shape-rendering='crispEdges'%3E%3Cpath d='M2 0h5v5L5 7H0V2z' fill='%2326522E'/%3E%3Cpath d='M3 1h3v3L4 6H1V3z' fill='%23090E0A'/%3E%3C/svg%3E";
const PLATE_LIGHT =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='7' height='7' shape-rendering='crispEdges'%3E%3Cpath d='M2 0h5v5L5 7H0V2z' fill='%232F4F34'/%3E%3Cpath d='M3 1h3v3L4 6H1V3z' fill='%23EFE8D8'/%3E%3C/svg%3E";

function frame(theme: { plate: string; glow: string; windows: string }): string {
  return `
  :is(${SIDEBARS}, ${MAIN_WINDOW}) {
    margin: 6px;
    border-style: solid !important;
    border-width: 3px !important;
    border-image: url("${theme.plate}") 3 !important;
    box-shadow: 0 0 18px ${theme.glow} !important;
  }
  ${MAIN_WINDOW} {
    background-color: ${theme.windows} !important;
  }`;
}

const dark: ChromeTheme = {
  colors: { background: "#090E0A", control: "#142016", accent: "#56B870" },
  flag: "--fo-wasteland",
  rules: `
  body {
    --fo-phosphor: #56b870;
    --fo-phosphor-dim: #2ee66b;
    --fo-amber: #ffb642;
    --fo-ink: #d4ecd8;
    --fo-plate: #101911;
    --fo-well: #070c08;

    --colors-accent-foreground: var(--fo-well);
    --colors-primary: var(--fo-phosphor);
    --colors-primary-foreground: var(--fo-well);
    --enrm-selection-bg: #1e4728;
    --fo-wasteland: 1;

    cursor: crosshair;
  }
  :root:not([data-fo-font="0"]) body {
    --paseo-ui-font: ${MONO};
  }

  /* CRT: scanlines over the whole window, a slow phosphor refresh beam down the deck. */
  :root:not([data-fo-scanlines="0"]) body::before {
    content: "";
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 2147483000;
    background: repeating-linear-gradient(to bottom, transparent 0 2px, rgba(0, 0, 0, 0.18) 2px 3px);
  }
  :root:not([data-fo-scanlines="0"]) ${MAIN_WINDOW}::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    height: 18%;
    top: -18%;
    pointer-events: none;
    background: linear-gradient(to bottom, transparent, rgba(86, 184, 112, 0.07), transparent);
    animation: fo-crt-sweep 11s linear infinite;
  }
  @keyframes fo-crt-sweep {
    to { top: 100%; }
  }

  [data-testid="wide-shell"] {
    background-color: #050806 !important;
    background-image: repeating-linear-gradient(-45deg, transparent 0 14px, rgba(255, 182, 66, 0.05) 14px 16px) !important;
  }
  ${frame({ plate: PLATE, glow: "rgba(86, 184, 112, 0.18)", windows: "var(--fo-plate)" })}

  /* RobCo status banner. */
  ${HEADER} {
    background-color: #0b140c !important;
    border-bottom: 2px solid var(--fo-phosphor) !important;
    box-shadow: inset 0 -6px 0 -4px var(--fo-amber);
  }
  ${HEADER} :is([data-testid="workspace-header-title"], [data-testid="workspace-header-subtitle"]),
  ${HEADER} :is([data-testid="workspace-header-title"], [data-testid="workspace-header-subtitle"]) * {
    color: var(--fo-phosphor) !important;
    font-family: var(--paseo-ui-font) !important;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  ${SIDEBARS}::before {
    content: "ROBCO INDUSTRIES (TM)  TERM-LINK";
    flex: none;
    height: 20px;
    padding: 0 8px;
    overflow: hidden;
    white-space: nowrap;
    font: 600 11px/20px var(--paseo-ui-font);
    letter-spacing: 0.12em;
    color: var(--fo-well);
    background: var(--fo-phosphor);
  }

  /* Terminal menu rows: a phosphor caret on the selected one. */
  [data-testid^="sidebar-"][aria-selected="true"] {
    box-shadow: inset 3px 0 0 var(--fo-amber);
  }
  [data-testid^="sidebar-"][aria-selected="true"],
  [data-testid^="sidebar-"][aria-selected="true"] * {
    color: var(--fo-amber) !important;
  }

  /* Prompts and text fields are sunken terminal wells. */
  [data-testid="message-input-root"] > * > * > *:first-child,
  body :is(input, textarea):not([data-testid="message-input-root"] *) {
    background-color: var(--fo-well) !important;
    color: var(--fo-phosphor) !important;
    border: 1px solid var(--fo-phosphor) !important;
    border-radius: 0 !important;
    box-shadow: inset 0 0 12px rgba(86, 184, 112, 0.15);
  }
  [data-testid="user-message"] > * > *:first-child {
    border: 1px solid rgba(86, 184, 112, 0.55) !important;
    border-radius: 0 !important;
    box-shadow: 0 0 10px rgba(86, 184, 112, 0.12);
  }
  [data-testid="assistant-message"] {
    text-shadow: 0 0 6px rgba(86, 184, 112, 0.35);
  }

  /* Armor-plate buttons and tabs. */
  body [data-fo-push="true"]:not(${TAB}):not(${HEADER} *) {
    background-color: #132213 !important;
    color: var(--fo-phosphor) !important;
    border-radius: 0 !important;
    clip-path: polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px);
    box-shadow: inset 0 0 0 1px var(--fo-phosphor);
  }
  body [data-fo-push="true"]:not(${TAB}):not(${HEADER} *) * {
    color: var(--fo-phosphor) !important;
  }
  ${TAB} {
    border-radius: 0 !important;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }
  ${TAB}[aria-selected="true"] {
    box-shadow: inset 0 -2px 0 var(--fo-amber);
    color: var(--fo-amber) !important;
  }
  ${TOOLBARS} [role="button"]:not(${TAB}):hover {
    box-shadow: 0 0 10px rgba(86, 184, 112, 0.45);
  }

  body ${POPUPS} {
    background-color: #0c140d !important;
    border: 1px solid var(--fo-phosphor) !important;
    border-radius: 0 !important;
    box-shadow: 0 0 16px rgba(86, 184, 112, 0.25) !important;
  }
  body ${MENU_ITEM}:is(:hover, :focus-visible, [aria-selected="true"]) {
    background-color: rgba(86, 184, 112, 0.16) !important;
  }
  body ${MENU_ITEM}:is(:hover, :focus-visible, [aria-selected="true"]) * {
    color: var(--fo-amber) !important;
  }
  body [role="tooltip"] {
    background-color: #0c140d !important;
    color: var(--fo-phosphor) !important;
    border: 1px solid var(--fo-amber) !important;
    border-radius: 0 !important;
  }

  body ::-webkit-scrollbar { width: 10px; height: 10px; }
  body ::-webkit-scrollbar-track { background: var(--fo-well); }
  body ::-webkit-scrollbar-thumb {
    background: var(--fo-phosphor);
    box-shadow: 0 0 6px var(--fo-phosphor);
  }
  /* T3-level markdown, code dumps, tool telemetry, streaming cursor & toasts. */
  ${CODE_BLOCK} {
    background-color: #060b07 !important;
    border: 1px solid var(--fo-phosphor) !important;
    border-radius: 0 !important;
    box-shadow: inset 0 0 14px rgba(86, 184, 112, 0.14);
    font-family: ${MONO} !important;
  }
  ${INLINE_CODE} {
    background-color: #132215 !important;
    color: #9ff2b4 !important;
    border: 1px solid rgba(86, 184, 112, 0.35);
    border-radius: 0 !important;
    padding: 1px 5px;
  }
  ${BLOCKQUOTE} {
    border-left: 3px solid var(--fo-amber) !important;
    background: rgba(255, 182, 66, 0.06);
    padding-left: 12px;
  }
  :is(${TOOL_BADGE}, ${TOOL_GROUP}, ${PLAN_CARD}) {
    border-color: rgba(86, 184, 112, 0.45) !important;
    border-radius: 0 !important;
    background-color: rgba(16, 25, 17, 0.9) !important;
  }
  ${TOAST} {
    background-color: #0c140d !important;
    border: 1px solid var(--fo-phosphor) !important;
    border-radius: 0 !important;
    box-shadow: 0 0 14px rgba(86, 184, 112, 0.28) !important;
  }
  ${ASSISTANT_MSG}[aria-busy="true"] :is(p, li):last-of-type::after,
  ${WORKING_DOT} {
    box-shadow: 0 0 8px var(--fo-phosphor);
  }
  ${ASSISTANT_MSG}[aria-busy="true"] :is(p, li):last-of-type::after {
    content: "▌";
    margin-left: 3px;
    color: var(--fo-amber);
    animation: fo-cursor-blink 0.9s steps(2, start) infinite;
  }
  @keyframes fo-cursor-blink {
    50% { opacity: 0; }
  }

  @media (prefers-reduced-motion: reduce) {
    ${MAIN_WINDOW}::after { animation: none; display: none; }
    ${ASSISTANT_MSG}[aria-busy="true"] :is(p, li):last-of-type::after { animation: none; }
  }`,
};

const light: ChromeTheme = {
  colors: { background: "#EFE8D8", control: "#FDFBF3", accent: "#2F4F34" },
  flag: "--fo-wasteland-light",
  rules: `
  body {
    --fo-olive: #2f4f34;
    --fo-brass: #c87d20;
    --fo-ink: #221d17;
    --fo-parchment: #efe8d8;

    --colors-foreground: var(--fo-ink);
    --colors-accent-foreground: #fffdf8;
    /* Paseo fades muted text toward the page; on parchment that lands near 2.5:1.
       Hold secondary/tertiary text at high-contrast olive-umber ink (>= 6.5:1). */
    --colors-foreground-extra-muted: #4a3f31;
    --colors-foreground-muted: #3a3126;
    --enrm-selection-bg: #dde6d8;
    --fo-wasteland-light: 1;
  }
  :root:not([data-fo-font="0"]) body {
    --paseo-ui-font: ${SERIF};
  }
  :root:not([data-fo-font="0"]) :is(${ASSISTANT_MSG}, ${USER_MSG}) {
    font-family: ${SERIF} !important;
  }
  :is(${ASSISTANT_MSG}, ${USER_MSG}) {
    color: #16120e !important;
    font-weight: 500;
    opacity: 1 !important;
    -webkit-font-smoothing: auto !important;
  }
  ${ASSISTANT_MSG} * {
    opacity: 1 !important;
  }
  ${ASSISTANT_MSG} :is(p, li, h1, h2, h3, h4, h5, h6, strong, em, td, th, span):not(a):not(code):not(pre *) {
    color: #16120e !important;
    -webkit-font-smoothing: auto !important;
  }
  ${ASSISTANT_MSG} :is(p, li, span, td, th, blockquote):not(strong):not(b):not(h1):not(h2):not(h3):not(h4):not(h5):not(h6):not(pre *) {
    font-weight: 500 !important;
  }
  ${ASSISTANT_MSG} a {
    color: var(--fo-olive) !important;
    text-decoration: underline;
  }
  [data-testid^="sidebar-"] {
    color: var(--fo-ink);
  }
  [data-testid^="sidebar-"][aria-selected="true"],
  [data-testid^="sidebar-"][aria-selected="true"] * {
    color: #16120e !important;
  }
  /* Surveyor's drafting paper: a faint grid, kept off the reading column. */
  [data-testid="wide-shell"] {
    background-color: #e4d9c2 !important;
    background-image:
      linear-gradient(rgba(47, 79, 52, 0.06) 1px, transparent 1px),
      linear-gradient(90deg, rgba(47, 79, 52, 0.06) 1px, transparent 1px) !important;
    background-size: 28px 28px !important;
  }
  ${frame({ plate: PLATE_LIGHT, glow: "rgba(43, 36, 29, 0.12)", windows: "#faf6eb" })}

  ${HEADER} {
    background-color: var(--fo-parchment) !important;
    border-bottom: 3px double var(--fo-olive) !important;
    box-shadow: inset 0 -7px 0 -4px var(--fo-brass);
  }
  ${HEADER} :is([data-testid="workspace-header-title"], [data-testid="workspace-header-subtitle"]) {
    font-family: ${MONO} !important;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--fo-olive) !important;
  }
  ${SIDEBARS}::before {
    content: "MOJAVE FIELD SURVEY  ·  ROBCO FORM 47-A";
    flex: none;
    height: 20px;
    padding: 0 8px;
    overflow: hidden;
    white-space: nowrap;
    font: 600 11px/20px ${MONO};
    letter-spacing: 0.1em;
    color: #fffdf8;
    background: var(--fo-olive);
  }

  [data-testid^="sidebar-"][aria-selected="true"] {
    box-shadow: inset 3px 0 0 var(--fo-brass);
  }

  [data-testid="user-message"] > * > *:first-child {
    background-color: #e6dec9 !important;
    color: var(--fo-ink) !important;
    border: 1px dashed var(--fo-olive) !important;
    border-radius: 2px !important;
  }
  [data-testid="user-message"] > * > *:first-child * {
    color: var(--fo-ink) !important;
  }
  [data-testid="message-input-root"] :is(textarea, input, [contenteditable="true"]) {
    color: var(--fo-ink) !important;
  }
  body :is(input, textarea):not([data-testid="message-input-root"] *) {
    border: 1px solid var(--fo-olive) !important;
    border-radius: 0 !important;
    background-color: #fffdf8 !important;
    color: var(--fo-ink) !important;
  }

  body [data-fo-push="true"]:not(${TAB}):not(${HEADER} *) {
    border-radius: 0 !important;
    clip-path: polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px);
    box-shadow: inset 0 0 0 1px var(--fo-olive);
  }
  ${TAB}[aria-selected="true"] {
    box-shadow: inset 0 -2px 0 var(--fo-brass);
  }

  body ${POPUPS} {
    background-color: #faf6eb !important;
    border: 1px solid var(--fo-olive) !important;
    border-radius: 0 !important;
    box-shadow: 3px 3px 0 rgba(47, 79, 52, 0.25) !important;
  }
  body [role="tooltip"] {
    background-color: #faf6eb !important;
    color: var(--fo-ink) !important;
    border: 1px solid var(--fo-brass) !important;
    border-radius: 0 !important;
  }

  /* Pre-war IBM green-bar tractor-feed printout code blocks & surveyor telemetry. */
  ${CODE_BLOCK} {
    background-color: #f7f3e6 !important;
    background-image: repeating-linear-gradient(to bottom, rgba(47, 79, 52, 0.08) 0 24px, transparent 24px 48px) !important;
    color: #1f1b16 !important;
    border: 1px solid var(--fo-olive) !important;
    border-radius: 0 !important;
    font-family: ${MONO} !important;
  }
  ${CODE_BLOCK} code {
    color: #1f1b16 !important;
  }
  ${INLINE_CODE} {
    background-color: #e6dec9 !important;
    color: #172b1a !important;
    font-weight: 500 !important;
    -webkit-font-smoothing: auto !important;
    border: 1px solid rgba(47, 79, 52, 0.35);
    border-radius: 2px !important;
    padding: 1px 5px;
  }
  ${BLOCKQUOTE} {
    border-left: 3px solid var(--fo-brass) !important;
    background: rgba(200, 125, 32, 0.08);
    color: #2b241d !important;
    padding-left: 12px;
  }
  :is(${TOOL_BADGE}, ${TOOL_GROUP}, ${PLAN_CARD}) {
    border-color: var(--fo-olive) !important;
    border-radius: 2px !important;
    color: var(--fo-ink);
  }
  ${TOAST} {
    background-color: #faf6eb !important;
    border: 1px solid var(--fo-olive) !important;
    border-radius: 0 !important;
    box-shadow: 3px 3px 0 rgba(47, 79, 52, 0.25) !important;
  }

  body ::-webkit-scrollbar-thumb { background: var(--fo-olive); }`,
};

export const wastelandThemes: readonly ChromeTheme[] = [dark, light];
