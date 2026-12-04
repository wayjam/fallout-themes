// Window chrome for the web and desktop apps: the parts eight palette colors cannot
// express. Modelled on maci0/paseo-win2k-theme, which draws its look with a stylesheet
// gated by a CSS style query on the theme's own color variables, plus a DOM marker for
// the things CSS cannot see (push buttons, a dialog's painted panel).
//
// Selectors are Paseo's data-testid names and ARIA roles, checked against the Paseo
// 0.17.6 desktop bundle. A Paseo release that renames them drops the matching rule until
// this plugin follows; the palette keeps working either way.
// Native apps have no document, so the palette is all they get; the guard below checks
// for it instead of importing react-native, which the plugin host supplies but Node does not.
import { getPreferences, subscribePreferences, type FalloutPreferences } from "./preferences";

export interface ChromeTheme {
  /** Palette colors, exactly as registered with addTheme. The style query matches them. */
  colors: { background: string; control: string; accent: string };
  /** Set on <body> while the query matches; the DOM marker reads it. */
  flag: string;
  /** Rules inside the style query, without the query wrapper. */
  rules: string;
}

interface StyleElement {
  textContent: string | null;
  remove(): void;
}

interface DomElement {
  setAttribute(name: string, value: string): void;
  removeAttribute?(name: string): void;
  querySelectorAll(selector: string): Iterable<DomElement>;
}

declare const document: {
  body: DomElement;
  documentElement: DomElement;
  head: { append(node: StyleElement): void };
  createElement(tagName: "style"): StyleElement;
  querySelectorAll(selector: string): Iterable<DomElement>;
};
declare function getComputedStyle(element: DomElement): {
  backgroundColor: string;
  borderTopWidth: string;
  getPropertyValue(property: string): string;
};
declare function requestAnimationFrame(callback: () => void): number;
declare function cancelAnimationFrame(handle: number): void;
declare class MutationObserver {
  constructor(callback: () => void);
  observe(
    target: DomElement,
    options: { childList?: boolean; subtree?: boolean; attributes?: boolean; attributeFilter?: string[] },
  ): void;
  disconnect(): void;
}

// Paseo maps a plugin palette onto its semantic colors as
// surface0 = background, surface2 = control, accent = accent (0.17.6).
function styleQuery(theme: ChromeTheme): string {
  const { background, control, accent } = theme.colors;
  return (
    `@container style(--colors-surface0: ${background}) and ` +
    `style(--colors-surface2: ${control}) and style(--colors-accent: ${accent})`
  );
}

export function chromeStylesheet(themes: readonly ChromeTheme[]): string {
  return themes
    .map((theme) => `${styleQuery(theme)} {\n${theme.rules.trim()}\n}\n`)
    .join("\n");
}

export const PUSH_BUTTON_ATTRIBUTE = "data-fo-push";
export const DIALOG_PANEL_ATTRIBUTE = "data-fo-dialog-panel";
const DIALOG_SCANNED_ATTRIBUTE = "data-fo-dialog-scanned";

// CSS cannot select on computed styles, so mark what the chrome needs: push buttons (the
// only <button>s Paseo draws with a border) and each dialog's painted panel (role="dialog"
// wraps it in transparent layers). Each element is measured once, and only while one of
// these themes' style queries matches.
function markElements(flags: readonly string[]): void {
  const active = flags.some((flag) => getComputedStyle(document.body).getPropertyValue(flag));
  if (!active) return;
  for (const button of document.querySelectorAll(`button:not([${PUSH_BUTTON_ATTRIBUTE}])`)) {
    const bordered = getComputedStyle(button).borderTopWidth !== "0px";
    button.setAttribute(PUSH_BUTTON_ATTRIBUTE, String(bordered));
  }
  for (const dialog of document.querySelectorAll(`[role="dialog"]:not([${DIALOG_SCANNED_ATTRIBUTE}])`)) {
    const panel = firstOpaque(dialog);
    if (!panel) continue;
    panel.setAttribute(DIALOG_PANEL_ATTRIBUTE, "");
    dialog.setAttribute(DIALOG_SCANNED_ATTRIBUTE, "");
  }
}

// The backdrop is translucent rgba(); the panel is the first opaque rgb() fill.
function firstOpaque(root: DomElement): DomElement | undefined {
  const opaque = (element: DomElement) => getComputedStyle(element).backgroundColor.startsWith("rgb(");
  if (opaque(root)) return root;
  for (const element of root.querySelectorAll("*")) {
    if (opaque(element)) return element;
  }
  return undefined;
}

/** Adds the window chrome on web and desktop; native apps get the palette only. */
export function installChrome(themes: readonly ChromeTheme[]): () => void {
  if (typeof document === "undefined") return () => {};
  const style = document.createElement("style");
  style.textContent = chromeStylesheet(themes);
  document.head.append(style);

  const applyPrefs = (prefs: FalloutPreferences) => {
    document.documentElement.setAttribute("data-fo-scanlines", prefs.scanlinesEnabled ? "1" : "0");
    document.documentElement.setAttribute("data-fo-font", prefs.fontOverride ? "1" : "0");
  };
  applyPrefs(getPreferences());
  const unsubPrefs = subscribePreferences(applyPrefs);

  const flags = themes.map((theme) => theme.flag);
  let frame = 0;
  const schedule = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      markElements(flags);
    });
  };
  // Paseo mounts dialogs and swaps the theme class after the plugin loads, so watch both.
  // The animation frame only coalesces bursts; the interval is what catches a mutation the
  // observer misses, and it stops scanning the moment no theme of ours is selected.
  const observer = new MutationObserver(schedule);
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["role"] });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  const interval = setInterval(schedule, 1000);
  schedule();

  return () => {
    observer.disconnect();
    unsubPrefs();
    clearInterval(interval);
    cancelAnimationFrame(frame);
    document.documentElement.removeAttribute?.("data-fo-scanlines");
    document.documentElement.removeAttribute?.("data-fo-font");
    style.remove();
  };
}
