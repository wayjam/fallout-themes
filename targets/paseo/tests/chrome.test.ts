import assert from "node:assert/strict";
import { test } from "node:test";
import { Window } from "happy-dom";
import { PIPBOY_DONE_AUDIO, PIPBOY_ERROR_AUDIO } from "../client/audio";
import { detectActiveScene, installBackdrop } from "../client/backdrop";
import { chromeStylesheet, installChrome, type ChromeTheme } from "../client/chrome";
import {
  cycleBackdropIntensity,
  DEFAULT_PREFERENCES,
  getPreferences,
  updatePreferences,
} from "../client/preferences";
import { vaultThemes } from "../client/vault";
import { wastelandThemes } from "../client/wasteland";

const themes = [...vaultThemes, ...wastelandThemes];

interface Harness {
  window: Window;
  /** Runs every scan the installer has queued, synchronously. */
  flush(): void;
}

// installChrome talks to the page through globals, so each test points them at its own
// happy-dom window. Frames and the scan interval are captured instead of scheduled, so
// the marker runs only when a test flushes it.
function harness(): Harness {
  const window = new Window();
  const queued: Array<() => void> = [];
  const page = globalThis as unknown as Record<string, unknown>;
  page.document = window.document;
  page.getComputedStyle = window.getComputedStyle.bind(window);
  page.requestAnimationFrame = (callback: () => void) => {
    queued.push(callback);
    return queued.length;
  };
  page.cancelAnimationFrame = () => {
    queued.length = 0;
  };
  page.setInterval = ((callback: () => void) => {
    const tick = () => {
      callback();
      queued.push(tick);
    };
    queued.push(tick);
    return queued.length;
  }) as unknown as typeof setInterval;
  page.clearInterval = (() => {
    queued.length = 0;
  }) as unknown as typeof clearInterval;
  page.MutationObserver = window.MutationObserver;
  return {
    window,
    flush() {
      for (let turn = 0; turn < 5 && queued.length; turn += 1) {
        const pending = queued.splice(0);
        for (const callback of pending) callback();
      }
    },
  };
}

import { readFileSync } from "node:fs";

test("chrome theme colors match index.client.tsx exact hex case", () => {
  const entry = readFileSync(new URL("../index.client.tsx", import.meta.url), "utf8");
  for (const theme of themes) {
    assert.ok(entry.includes(`background: "${theme.colors.background}"`), `${theme.flag} background`);
    assert.ok(entry.includes(`control: "${theme.colors.control}"`), `${theme.flag} control`);
    assert.ok(entry.includes(`accent: "${theme.colors.accent}"`), `${theme.flag} accent`);
  }
});

test("every theme's style query names its own palette and flag", () => {
  const css = chromeStylesheet(themes);
  for (const theme of themes) {
    assert.ok(css.includes(`style(--colors-surface0: ${theme.colors.background})`), theme.flag);
    assert.ok(css.includes(`style(--colors-surface2: ${theme.colors.control})`), theme.flag);
    assert.ok(css.includes(`style(--colors-accent: ${theme.colors.accent})`), theme.flag);
    assert.ok(css.includes(`${theme.flag}: 1`), theme.flag);
  }
});

// happy-dom does not evaluate CSS style queries, and the desktop app's Chromium does, so the
// gating is checked on the stylesheet itself: each theme's rules sit in their own query, that
// query names only that theme's palette, and no rule escapes a query.
test("each theme's rules are gated on its own palette", () => {
  const css = chromeStylesheet(themes);
  const queries = css.split(/@container style\(--colors-surface0: /).slice(1);
  assert.equal(queries.length, themes.length);

  for (const theme of themes) {
    const own = queries.filter((query) => query.startsWith(theme.colors.background));
    assert.equal(own.length, 1, theme.flag);
    assert.ok(own[0]!.includes(`${theme.flag}: 1`), theme.flag);
    for (const other of themes) {
      if (other === theme) continue;
      assert.equal(own[0]!.includes(`${other.flag}: 1`), false, `${theme.flag} leaks ${other.flag}`);
    }
  }

  const outside = css.replace(/@container style[^{]*\{[\s\S]*?\n\}\n/g, "");
  assert.equal(outside.trim(), "");
});

test("installChrome injects one stylesheet and removes it on cleanup", () => {
  const { window } = harness();

  const remove = installChrome(themes);
  const styles = window.document.head.querySelectorAll("style");
  assert.equal(styles.length, 1);
  assert.ok(styles[0]!.textContent!.includes("ROBCO INDUSTRIES"));
  assert.ok(styles[0]!.textContent!.includes("VAULT 33"));

  remove();
  assert.equal(window.document.head.querySelectorAll("style").length, 0);
});

test("marks bordered buttons and a dialog's opaque panel, including nodes added later", () => {
  const { window, flush } = harness();
  window.document.body.style.setProperty("--fo-wasteland", "1");
  window.document.body.innerHTML = `
    <button id="push" style="border-top-width: 1px">OK</button>
    <button id="flat" style="border-top-width: 0px">icon</button>
    <div role="dialog">
      <div id="veil" style="background-color: rgba(0,0,0,0.4)">
        <div id="panel" style="background-color: rgb(9,14,10)"></div>
      </div>
    </div>`;

  installChrome(themes);
  flush();

  const byId = (id: string) => window.document.getElementById(id)!;
  assert.equal(byId("push").getAttribute("data-fo-push"), "true");
  assert.equal(byId("flat").getAttribute("data-fo-push"), "false");
  assert.equal(byId("panel").hasAttribute("data-fo-dialog-panel"), true);
  assert.equal(byId("veil").hasAttribute("data-fo-dialog-panel"), false);

  window.document.body.insertAdjacentHTML(
    "beforeend",
    `<button id="late" style="border-top-width: 2px">LATER</button>`,
  );
  flush();
  assert.equal(byId("late").getAttribute("data-fo-push"), "true");
  // Measured once: a second pass does not re-stamp a button it already saw.
  byId("push").setAttribute("data-fo-push", "stale");
  flush();
  assert.equal(byId("push").getAttribute("data-fo-push"), "stale");
});

test("marks nothing while another theme is selected, then marks once it is", () => {
  const { window, flush } = harness();
  window.document.body.innerHTML = `<button id="push" style="border-top-width: 1px">OK</button>`;

  installChrome(themes);
  flush();
  const button = window.document.getElementById("push")!;
  assert.equal(button.hasAttribute("data-fo-push"), false);

  window.document.body.style.setProperty("--fo-vault", "1");
  window.document.documentElement.setAttribute("class", "theme-fallout-vault-33");
  flush();
  assert.equal(button.getAttribute("data-fo-push"), "true");
});

test("detectActiveScene maps the active CSS flag and returns null otherwise", () => {
  assert.equal(detectActiveScene((f) => (f === "--fo-wasteland" ? "1" : "")), "wasteland-dark");
  assert.equal(detectActiveScene((f) => (f === "--fo-wasteland-light" ? "1" : "")), "wasteland-light");
  assert.equal(detectActiveScene((f) => (f === "--fo-vault" ? "1" : "")), "vault-dark");
  assert.equal(detectActiveScene((f) => (f === "--fo-vault-light" ? "1" : "")), "vault-light");
  assert.equal(detectActiveScene(() => ""), null);
});

test("installBackdrop mounts a single canvas and removes it on cleanup", () => {
  const { window } = harness();
  updatePreferences(DEFAULT_PREFERENCES);
  const remove = installBackdrop();
  const canvas = window.document.getElementById("fallout-backdrop-canvas");
  assert.ok(canvas);
  assert.equal(canvas.getAttribute("aria-hidden"), "true");

  remove();
  assert.equal(window.document.getElementById("fallout-backdrop-canvas"), null);
});

test("preferences toggle scanlines and font attributes on documentElement", () => {
  const { window } = harness();
  updatePreferences(DEFAULT_PREFERENCES);
  const remove = installChrome(themes);

  assert.equal(window.document.documentElement.getAttribute("data-fo-scanlines"), "1");
  assert.equal(window.document.documentElement.getAttribute("data-fo-font"), "1");

  updatePreferences({ scanlinesEnabled: false, fontOverride: false });
  assert.equal(window.document.documentElement.getAttribute("data-fo-scanlines"), "0");
  assert.equal(window.document.documentElement.getAttribute("data-fo-font"), "0");

  assert.equal(cycleBackdropIntensity(), "immersive");
  assert.equal(getPreferences().backdropIntensity, "immersive");

  updatePreferences(DEFAULT_PREFERENCES);
  remove();
});

test("synthesized Pip-Boy audio payloads are valid base64 RIFF/WAVE", () => {
  for (const cue of [PIPBOY_DONE_AUDIO, PIPBOY_ERROR_AUDIO]) {
    assert.equal(cue.mimeType, "audio/wav");
    const bytes = Buffer.from(cue.base64, "base64");
    assert.equal(bytes.subarray(0, 4).toString("ascii"), "RIFF");
    assert.equal(bytes.subarray(8, 12).toString("ascii"), "WAVE");
    assert.ok(bytes.length > 44);
  }
});
