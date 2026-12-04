// Fallout: Vault 33. The dark variant is a riveted teal bulkhead with brass gauges; the
// light variant is the sunlit atrium, cream enamel and vault-suit blue.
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
  WORKING_DOT,
} from "./selectors";

const SANS = `"Oswald", "DIN Alternate", "Arial Narrow", "Segoe UI", sans-serif`;

// Riveted plate: brass rim with four corner rivets.
const RIVETS =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='8'%3E%3Crect width='8' height='8' fill='%23E5A93B'/%3E%3Crect x='2' y='2' width='4' height='4' fill='%230D1821'/%3E%3Ccircle cx='1.5' cy='1.5' r='1' fill='%23F2ECE1'/%3E%3Ccircle cx='6.5' cy='1.5' r='1' fill='%23F2ECE1'/%3E%3Ccircle cx='1.5' cy='6.5' r='1' fill='%23F2ECE1'/%3E%3Ccircle cx='6.5' cy='6.5' r='1' fill='%23F2ECE1'/%3E%3C/svg%3E";
const RIVETS_LIGHT =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='8'%3E%3Crect width='8' height='8' fill='%231B5E8A'/%3E%3Crect x='2' y='2' width='4' height='4' fill='%23EFE9DA'/%3E%3Ccircle cx='1.5' cy='1.5' r='1' fill='%23E5A93B'/%3E%3Ccircle cx='6.5' cy='1.5' r='1' fill='%23E5A93B'/%3E%3Ccircle cx='1.5' cy='6.5' r='1' fill='%23E5A93B'/%3E%3Ccircle cx='6.5' cy='6.5' r='1' fill='%23E5A93B'/%3E%3C/svg%3E";

function frame(theme: { plate: string; shadow: string; windows: string }): string {
  return `
  :is(${SIDEBARS}, ${MAIN_WINDOW}) {
    margin: 8px;
    border-style: solid !important;
    border-width: 4px !important;
    border-image: url("${theme.plate}") 4 !important;
    box-shadow: 0 2px 10px ${theme.shadow} !important;
  }
  ${MAIN_WINDOW} {
    background-color: ${theme.windows} !important;
  }`;
}

const dark: ChromeTheme = {
  colors: { background: "#0D1821", control: "#182E3D", accent: "#E5A93B" },
  flag: "--fo-vault",
  rules: `
  body {
    --fo-brass: #e5a93b;
    --fo-brass-bright: #ffd166;
    --fo-steel: #132430;
    --fo-ink: #f2ece1;
    --fo-well: #0e1c26;

    --colors-accent-foreground: #0d1821;
    --colors-primary: var(--fo-brass);
    --colors-primary-foreground: #0d1821;
    --enrm-selection-bg: #1d4730;
    --fo-vault: 1;
  }
  :root:not([data-fo-font="0"]) body {
    --paseo-ui-font: ${SANS};
  }

  /* Slow gauge needle sweeping the right edge of the deck. */
  ${MAIN_WINDOW}::after {
    content: "";
    position: absolute;
    top: 12px;
    bottom: 12px;
    width: 2px;
    right: 6px;
    pointer-events: none;
    background: linear-gradient(var(--fo-brass), transparent 30%, transparent 70%, var(--fo-brass));
    opacity: 0.55;
    animation: fo-gauge 7s ease-in-out infinite;
  }
  @keyframes fo-gauge {
    50% { opacity: 0.15; }
  }

  [data-testid="wide-shell"] {
    background-color: #081016 !important;
    background-image: radial-gradient(circle at 1px 1px, rgba(229, 169, 59, 0.28) 1px, transparent 1.5px) !important;
    background-size: 46px 46px !important;
  }
  ${frame({ plate: RIVETS, shadow: "rgba(0, 0, 0, 0.45)", windows: "var(--fo-steel)" })}

  /* Vault-Tec enamel beam with brass trim. */
  ${HEADER} {
    background: linear-gradient(#1b5e8a, #13283a) !important;
    border-bottom: 3px solid var(--fo-brass) !important;
  }
  ${HEADER} :is([data-testid="workspace-header-title"], [data-testid="workspace-header-subtitle"]),
  ${HEADER} :is([data-testid="workspace-header-title"], [data-testid="workspace-header-subtitle"]) * {
    color: var(--fo-brass-bright) !important;
    font-family: var(--paseo-ui-font) !important;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  ${SIDEBARS}::before {
    content: "VAULT 33  ·  OVERSEER CONSOLE";
    flex: none;
    height: 22px;
    padding: 0 10px;
    overflow: hidden;
    white-space: nowrap;
    font: 700 12px/22px var(--paseo-ui-font);
    letter-spacing: 0.14em;
    color: #0d1821;
    background: var(--fo-brass);
  }

  /* Enamel nameplate on the active row. */
  [data-testid^="sidebar-"][aria-selected="true"] {
    box-shadow: inset 3px 0 0 var(--fo-brass);
    background-image: linear-gradient(rgba(229, 169, 59, 0.1), rgba(229, 169, 59, 0.1));
  }
  [data-testid^="sidebar-"][aria-selected="true"],
  [data-testid^="sidebar-"][aria-selected="true"] * {
    color: var(--fo-brass-bright) !important;
  }

  /* Bakelite wells. */
  [data-testid="message-input-root"] > * > * > *:first-child,
  body :is(input, textarea):not([data-testid="message-input-root"] *) {
    background-color: var(--fo-well) !important;
    border: 1px solid var(--fo-brass) !important;
    border-radius: 8px !important;
    box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.45);
  }
  [data-testid="user-message"] > * > *:first-child {
    border: 1px solid var(--fo-brass) !important;
    border-radius: 14px !important;
    box-shadow: 0 0 0 3px rgba(229, 169, 59, 0.15);
  }

  body [data-fo-push="true"]:not(${TAB}):not(${HEADER} *) {
    background: linear-gradient(#25465e, #1c3547) !important;
    border: 1px solid var(--fo-brass) !important;
    border-radius: 8px !important;
  }
  body [data-fo-push="true"]:not(${TAB}):not(${HEADER} *) * {
    color: var(--fo-brass-bright) !important;
  }
  ${TAB} { letter-spacing: 0.04em; text-transform: uppercase; }
  ${TAB}[aria-selected="true"] {
    box-shadow: inset 0 -3px 0 var(--fo-brass);
    color: var(--fo-brass-bright) !important;
  }
  ${TOOLBARS} [role="button"]:not(${TAB}):hover {
    box-shadow: 0 0 0 1px var(--fo-brass);
  }

  body ${POPUPS} {
    background-color: #12202c !important;
    border: 1px solid var(--fo-brass) !important;
    border-radius: 10px !important;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5) !important;
  }
  body ${POPUPS}::before {
    content: "VAULT 33";
    display: block;
    margin: -8px -8px 6px;
    padding: 3px 10px;
    font: 700 11px/18px var(--paseo-ui-font);
    letter-spacing: 0.16em;
    color: #0d1821;
    background: var(--fo-brass);
  }
  body ${MENU_ITEM}:is(:hover, :focus-visible, [aria-selected="true"]) {
    background-color: rgba(229, 169, 59, 0.16) !important;
  }
  body ${MENU_ITEM}:is(:hover, :focus-visible, [aria-selected="true"]) * {
    color: var(--fo-brass-bright) !important;
  }
  body [role="tooltip"] {
    background-color: #12202c !important;
    color: var(--fo-brass-bright) !important;
    border: 1px solid var(--fo-brass) !important;
    border-radius: 6px !important;
  }

  body ::-webkit-scrollbar { width: 12px; height: 12px; }
  body ::-webkit-scrollbar-track { background: #0b1620; }
  body ::-webkit-scrollbar-thumb {
    background: #1e445e;
    border: 2px solid var(--fo-brass);
    border-radius: 6px;
  }

  /* T3-level Pip-Boy Mk V code blocks, brass telemetry badges, streaming cursor & toasts. */
  ${CODE_BLOCK} {
    background-color: #09130d !important;
    border: 2px solid #5c6970 !important;
    border-top-color: var(--fo-brass) !important;
    border-radius: 10px !important;
    box-shadow: inset 0 0 12px rgba(108, 232, 150, 0.12);
  }
  ${INLINE_CODE} {
    background-color: #10241a !important;
    color: #82e8a2 !important;
    border: 1px solid rgba(229, 169, 59, 0.35);
    border-radius: 5px !important;
    padding: 1px 5px;
  }
  ${BLOCKQUOTE} {
    border-left: 3px solid var(--fo-brass) !important;
    background: rgba(229, 169, 59, 0.08);
    padding-left: 12px;
  }
  :is(${TOOL_BADGE}, ${TOOL_GROUP}, ${PLAN_CARD}) {
    border-color: rgba(229, 169, 59, 0.45) !important;
    border-radius: 8px !important;
    background-color: rgba(19, 36, 48, 0.92) !important;
  }
  ${TOAST} {
    background-color: #12202c !important;
    border: 1px solid var(--fo-brass) !important;
    border-radius: 10px !important;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5) !important;
  }
  ${WORKING_DOT} {
    box-shadow: 0 0 8px var(--fo-brass);
  }
  ${ASSISTANT_MSG}[aria-busy="true"] :is(p, li):last-of-type::after {
    content: "▌";
    margin-left: 3px;
    color: var(--fo-brass);
    animation: fo-vault-blink 1s steps(2, start) infinite;
  }
  @keyframes fo-vault-blink {
    50% { opacity: 0; }
  }

  @media (prefers-reduced-motion: reduce) {
    ${MAIN_WINDOW}::after { animation: none; }
    ${ASSISTANT_MSG}[aria-busy="true"] :is(p, li):last-of-type::after { animation: none; }
  }`,
};

const light: ChromeTheme = {
  colors: { background: "#EFE9DA", control: "#FCF9F2", accent: "#1B5E8A" },
  flag: "--fo-vault-light",
  rules: `
  body {
    --fo-blue: #1b5e8a;
    --fo-brass: #d99b26;
    --fo-ink: #16222e;
    --fo-cream: #efe9da;

    --colors-foreground: var(--fo-ink);
    --colors-foreground-muted: #2c3d4f;
    --colors-foreground-extra-muted: #3e5060;
    --colors-accent-foreground: #fffdf7;
    --enrm-selection-bg: #d6e6f2;
    --fo-vault-light: 1;
  }
  :root:not([data-fo-font="0"]) body {
    --paseo-ui-font: ${SANS};
  }
  :is(${ASSISTANT_MSG}, [data-testid="user-message"]) {
    color: #0f1a24 !important;
    opacity: 1 !important;
    -webkit-font-smoothing: auto !important;
  }
  ${ASSISTANT_MSG} * {
    opacity: 1 !important;
  }
  ${ASSISTANT_MSG} :is(p, li, h1, h2, h3, h4, h5, h6, strong, em, td, th, span):not(a):not(code):not(pre *) {
    color: #0f1a24 !important;
    -webkit-font-smoothing: auto !important;
  }
  ${ASSISTANT_MSG} :is(p, li, span, td, th, blockquote):not(strong):not(b):not(h1):not(h2):not(h3):not(h4):not(h5):not(h6):not(pre *) {
    font-weight: 500 !important;
  }
  ${ASSISTANT_MSG} a {
    color: #12405e !important;
    text-decoration: underline;
  }
  [data-testid^="sidebar-"] {
    color: var(--fo-ink);
  }
  [data-testid^="sidebar-"][aria-selected="true"],
  [data-testid^="sidebar-"][aria-selected="true"] * {
    color: #0e1a24 !important;
  }
  [data-testid="wide-shell"] {
    background-color: #e4dcc8 !important;
    background-image: radial-gradient(circle at 1px 1px, rgba(27, 94, 138, 0.25) 1px, transparent 1.5px) !important;
    background-size: 42px 42px !important;
  }
  ${frame({ plate: RIVETS_LIGHT, shadow: "rgba(27, 94, 138, 0.18)", windows: "#f7f3e8" })}

  ${HEADER} {
    background: linear-gradient(#f7f3e8, #efe9da) !important;
    border-bottom: 3px solid var(--fo-blue) !important;
    box-shadow: inset 0 -6px 0 -3px var(--fo-brass);
  }
  ${HEADER} :is([data-testid="workspace-header-title"], [data-testid="workspace-header-subtitle"]) {
    font-family: var(--paseo-ui-font) !important;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--fo-blue) !important;
  }
  ${SIDEBARS}::before {
    content: "VAULT 33  ·  ATRIUM DIRECTORY";
    flex: none;
    height: 22px;
    padding: 0 10px;
    overflow: hidden;
    white-space: nowrap;
    font: 700 12px/22px var(--paseo-ui-font);
    letter-spacing: 0.14em;
    color: #fffdf7;
    background: var(--fo-blue);
  }

  [data-testid^="sidebar-"][aria-selected="true"] {
    box-shadow: inset 3px 0 0 var(--fo-blue);
  }

  [data-testid="message-input-root"] :is(textarea, input, [contenteditable="true"]) {
    color: var(--fo-ink) !important;
  }
  body :is(input, textarea):not([data-testid="message-input-root"] *) {
    border: 1px solid var(--fo-blue) !important;
    border-radius: 8px !important;
    background-color: #fffdf7 !important;
    color: var(--fo-ink) !important;
  }
  [data-testid="user-message"] > * > *:first-child {
    background-color: #e8dfc8 !important;
    color: var(--fo-ink) !important;
    border: 1px solid var(--fo-blue) !important;
    border-radius: 14px !important;
  }
  [data-testid="user-message"] > * > *:first-child * {
    color: var(--fo-ink) !important;
  }

  body [data-fo-push="true"]:not(${TAB}):not(${HEADER} *) {
    border: 1px solid var(--fo-blue) !important;
    border-radius: 8px !important;
  }
  ${TAB}[aria-selected="true"] { box-shadow: inset 0 -3px 0 var(--fo-brass); }

  body ${POPUPS} {
    background-color: #f7f3e8 !important;
    border: 1px solid var(--fo-blue) !important;
    border-radius: 10px !important;
    box-shadow: 0 6px 18px rgba(27, 94, 138, 0.18) !important;
  }
  body [role="tooltip"] {
    background-color: #fffdf7 !important;
    color: var(--fo-ink) !important;
    border: 1px solid var(--fo-blue) !important;
    border-radius: 6px !important;
  }

  ${CODE_BLOCK} {
    background-color: #f4efe2 !important;
    background-image: repeating-linear-gradient(to bottom, rgba(27, 94, 138, 0.05) 0 24px, transparent 24px 48px) !important;
    color: #122230 !important;
    border: 2px solid var(--fo-blue) !important;
    border-radius: 10px !important;
  }
  ${CODE_BLOCK} code {
    color: #122230 !important;
  }
  ${INLINE_CODE} {
    background-color: #e4dcc8 !important;
    color: #0e334c !important;
    font-weight: 500 !important;
    -webkit-font-smoothing: auto !important;
    border: 1px solid rgba(27, 94, 138, 0.35) !important;
    border-radius: 5px !important;
    padding: 1px 5px;
  }
  ${BLOCKQUOTE} {
    border-left: 3px solid var(--fo-brass) !important;
    background: rgba(217, 155, 38, 0.08);
    color: #182633 !important;
    padding-left: 12px;
  }
  :is(${TOOL_BADGE}, ${TOOL_GROUP}, ${PLAN_CARD}) {
    border-color: rgba(27, 94, 138, 0.4) !important;
    border-radius: 8px !important;
    color: var(--fo-ink);
  }
  ${TOAST} {
    background-color: #f7f3e8 !important;
    border: 1px solid var(--fo-blue) !important;
    border-radius: 10px !important;
    box-shadow: 0 6px 18px rgba(27, 94, 138, 0.18) !important;
  }

  body ::-webkit-scrollbar-thumb { background: var(--fo-blue); border-radius: 6px; }`,
};

export const vaultThemes: readonly ChromeTheme[] = [dark, light];
