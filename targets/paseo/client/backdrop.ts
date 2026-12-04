// Procedural Canvas 2D backdrop engine for Fallout Themes (Desktop & Web only).
// Modelled on ZayneTheme's non-destructive overlay approach: mounts a single fixed
// pointer-events:none canvas, detects which Fallout theme is active via the CSS flags set
// by chrome.ts, and pauses the animation loop whenever hidden, idle, or inactive.

import {
  getPreferences,
  subscribePreferences,
  type BackdropIntensity,
  type FalloutPreferences,
} from "./preferences";

export type BackdropScene =
  | "wasteland-dark"
  | "wasteland-light"
  | "vault-dark"
  | "vault-light";

const SCENE_FLAGS: ReadonlyArray<{ flag: string; scene: BackdropScene }> = [
  { flag: "--fo-wasteland", scene: "wasteland-dark" },
  { flag: "--fo-wasteland-light", scene: "wasteland-light" },
  { flag: "--fo-vault", scene: "vault-dark" },
  { flag: "--fo-vault-light", scene: "vault-light" },
];

const INTENSITY_ALPHA: Record<BackdropIntensity, number> = {
  subtle: 0.45,
  balanced: 0.85,
  immersive: 1.3,
};

interface Canvas2DContext {
  strokeStyle: string;
  fillStyle: string;
  lineWidth: number;
  beginPath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  arc(x: number, y: number, r: number, start: number, end: number): void;
  ellipse(x: number, y: number, rx: number, ry: number, rot: number, start: number, end: number): void;
  closePath(): void;
  stroke(): void;
  fill(): void;
  save(): void;
  restore(): void;
  translate(x: number, y: number): void;
  rotate(angle: number): void;
  clearRect(x: number, y: number, w: number, h: number): void;
  setTransform(a: number, b: number, c: number, d: number, e: number, f: number): void;
}

interface CanvasLike {
  id: string;
  width: number;
  height: number;
  style: Record<string, string>;
  setAttribute(name: string, value: string): void;
  getContext(id: "2d"): Canvas2DContext | null;
  remove(): void;
}

interface DocumentLike {
  hidden?: boolean;
  body: { appendChild(node: unknown): unknown } | null;
  documentElement: {
    setAttribute(name: string, value: string): void;
    removeAttribute(name: string): void;
  };
  getElementById(id: string): CanvasLike | null;
  createElement(tag: "canvas"): CanvasLike;
  addEventListener(type: string, listener: () => void): void;
  removeEventListener(type: string, listener: () => void): void;
}
declare const document: DocumentLike | undefined;
const CANVAS_ID = "fallout-backdrop-canvas";

export function detectActiveScene(
  readFlag: (flag: string) => string,
): BackdropScene | null {
  for (const entry of SCENE_FLAGS) {
    if (readFlag(entry.flag).trim()) return entry.scene;
  }
  return null;
}

function drawWastelandDark(
  ctx: Canvas2DContext,
  w: number,
  h: number,
  t: number,
  alpha: number,
): void {
  // Subtle phosphor grid
  ctx.strokeStyle = `rgba(86, 184, 112, ${0.045 * alpha})`;
  ctx.lineWidth = 1;
  const step = 48;
  ctx.beginPath();
  for (let x = 0; x < w; x += step) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, h);
  }
  for (let y = 0; y < h; y += step) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(w, y + 0.5);
  }
  ctx.stroke();

  // Bottom oscilloscope waveform
  const baseY = h - 42;
  ctx.strokeStyle = `rgba(86, 184, 112, ${0.22 * alpha})`;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 6) {
    const phase = x * 0.018 - t * 1.4;
    const pulse = Math.pow(Math.max(0, Math.sin(phase * 0.35)), 8) * 14;
    const y = baseY + Math.sin(phase) * 4 - pulse;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // V.A.T.S. corner reticles
  const m = 22;
  const len = 18;
  ctx.strokeStyle = `rgba(255, 182, 66, ${0.22 * alpha})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(m, m + len);
  ctx.lineTo(m, m);
  ctx.lineTo(m + len, m);
  ctx.moveTo(w - m - len, m);
  ctx.lineTo(w - m, m);
  ctx.lineTo(w - m, m + len);
  ctx.moveTo(m, h - m - len);
  ctx.lineTo(m, h - m);
  ctx.lineTo(m + len, h - m);
  ctx.moveTo(w - m - len, h - m);
  ctx.lineTo(w - m, h - m);
  ctx.lineTo(w - m, h - m - len);
  ctx.stroke();
}

function drawWastelandLight(
  ctx: Canvas2DContext,
  w: number,
  h: number,
  t: number,
  alpha: number,
): void {
  // Mojave topographic contour bands in the bottom-right
  ctx.strokeStyle = `rgba(47, 79, 52, ${0.065 * alpha})`;
  ctx.lineWidth = 1;
  const cx = w * 0.84;
  const cy = h * 0.78;
  for (let i = 1; i <= 7; i += 1) {
    ctx.beginPath();
    const rx = 55 * i;
    const ry = 34 * i;
    for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.2) {
      const wobble = 1 + 0.08 * Math.sin(a * 3 + i * 0.7);
      const px = cx + Math.cos(a) * rx * wobble;
      const py = cy + Math.sin(a) * ry * wobble;
      if (a === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // Gently swaying surveyor compass needle
  const nx = w - 64;
  const ny = h - 64;
  const angle = Math.sin(t * 0.35) * 0.18 - Math.PI / 6;
  ctx.save();
  ctx.translate(nx, ny);
  ctx.strokeStyle = `rgba(200, 125, 32, ${0.22 * alpha})`;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.rotate(angle);
  ctx.fillStyle = `rgba(200, 125, 32, ${0.28 * alpha})`;
  ctx.beginPath();
  ctx.moveTo(0, -19);
  ctx.lineTo(4, 0);
  ctx.lineTo(-4, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawVaultDark(
  ctx: Canvas2DContext,
  w: number,
  h: number,
  t: number,
  alpha: number,
): void {
  // Vault-Tec sonar radar in top-right
  const cx = w - 90;
  const cy = 96;
  ctx.strokeStyle = `rgba(229, 169, 59, ${0.12 * alpha})`;
  ctx.lineWidth = 1;
  for (const r of [28, 56, 84]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  const sweep = (t * 0.45) % (Math.PI * 2);
  ctx.strokeStyle = `rgba(76, 201, 240, ${0.24 * alpha})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(sweep) * 84, cy + Math.sin(sweep) * 84);
  ctx.stroke();

  // Right-edge telemetry tick marks
  ctx.strokeStyle = `rgba(229, 169, 59, ${0.18 * alpha})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let y = 160; y < h - 40; y += 16) {
    const tick = y % 64 === 0 ? 10 : 5;
    ctx.moveTo(w - tick - 8, y + 0.5);
    ctx.lineTo(w - 8, y + 0.5);
  }
  ctx.stroke();
}

function drawVaultLight(
  ctx: Canvas2DContext,
  w: number,
  h: number,
  t: number,
  alpha: number,
): void {
  // Pre-war architectural blueprint edge ticks & atomic orbit
  ctx.strokeStyle = `rgba(27, 94, 138, ${0.09 * alpha})`;
  ctx.lineWidth = 1;
  const cx = w - 92;
  const cy = 92;
  for (let i = 0; i < 3; i += 1) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((Math.PI / 3) * i + t * 0.08);
    ctx.beginPath();
    ctx.ellipse(0, 0, 48, 16, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function installBackdrop(): () => void {
  if (typeof document === "undefined" || !document.body) return () => {};
  const doc = document;
  if (!doc.body) return () => {};

  doc.getElementById(CANVAS_ID)?.remove();
  const canvas = doc.createElement("canvas");
  canvas.id = CANVAS_ID;
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100vw",
    height: "100vh",
    pointerEvents: "none",
    zIndex: "9997",
    display: "none",
  });
  doc.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  const win = globalThis as unknown as {
    innerWidth?: number;
    innerHeight?: number;
    devicePixelRatio?: number;
    matchMedia?: (q: string) => { matches: boolean };
    getComputedStyle(el: unknown): { getPropertyValue(prop: string): string };
    addEventListener?(type: string, fn: () => void): void;
    removeEventListener?(type: string, fn: () => void): void;
    requestAnimationFrame(fn: (now: number) => void): number;
    cancelAnimationFrame(id: number): void;
    MutationObserver: new (fn: () => void) => {
      observe(target: unknown, opts: Record<string, unknown>): void;
      disconnect(): void;
    };
  };

  let raf = 0;
  let disposed = false;
  let prefs: FalloutPreferences = getPreferences();

  const reducedMotion = () =>
    Boolean(win.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

  const resize = () => {
    const dpr = Math.min(win.devicePixelRatio || 1, 2);
    const w = Math.max(1, win.innerWidth || 1280);
    const h = Math.max(1, win.innerHeight || 800);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const renderOnce = (now: number) => {
    if (disposed || !ctx) return;
    const scene = detectActiveScene((flag) =>
      win.getComputedStyle(doc.body).getPropertyValue(flag),
    );
    if (!scene || !prefs.backdropEnabled) {
      canvas.style.display = "none";
      doc.documentElement.removeAttribute("data-fo-backdrop");
      raf = 0;
      return;
    }

    canvas.style.display = "block";
    canvas.style.mixBlendMode = scene.endsWith("light") ? "multiply" : "screen";
    doc.documentElement.setAttribute("data-fo-backdrop", "1");

    const w = Math.max(1, win.innerWidth || 1280);
    const h = Math.max(1, win.innerHeight || 800);
    const t = now * 0.001;
    const alpha = INTENSITY_ALPHA[prefs.backdropIntensity];

    ctx.clearRect(0, 0, w, h);
    if (scene === "wasteland-dark") drawWastelandDark(ctx, w, h, t, alpha);
    else if (scene === "wasteland-light") drawWastelandLight(ctx, w, h, t, alpha);
    else if (scene === "vault-dark") drawVaultDark(ctx, w, h, t, alpha);
    else drawVaultLight(ctx, w, h, t, alpha);

    if (!doc.hidden && !reducedMotion()) {
      raf = win.requestAnimationFrame(renderOnce);
    } else {
      raf = 0;
    }
  };

  const sync = () => {
    if (disposed) return;
    if (raf) {
      win.cancelAnimationFrame(raf);
      raf = 0;
    }
    const scene = detectActiveScene((flag) =>
      win.getComputedStyle(doc.body).getPropertyValue(flag),
    );
    if (!scene || !prefs.backdropEnabled || doc.hidden) {
      if (!scene || !prefs.backdropEnabled) {
        canvas.style.display = "none";
        doc.documentElement.removeAttribute("data-fo-backdrop");
      }
      return;
    }
    resize();
    raf = win.requestAnimationFrame(renderOnce);
  };

  const onVisibility = () => sync();
  const onResize = () => {
    resize();
    sync();
  };

  const unsubPrefs = subscribePreferences((next) => {
    prefs = next;
    sync();
  });

  const observer = new win.MutationObserver(sync);
  observer.observe(doc.documentElement, { attributes: true, attributeFilter: ["class", "style"] });
  doc.addEventListener("visibilitychange", onVisibility);
  win.addEventListener?.("resize", onResize);
  resize();
  sync();

  return () => {
    disposed = true;
    if (raf) win.cancelAnimationFrame(raf);
    observer.disconnect();
    unsubPrefs();
    doc.removeEventListener("visibilitychange", onVisibility);
    win.removeEventListener?.("resize", onResize);
    doc.documentElement.removeAttribute("data-fo-backdrop");
    canvas.remove();
  };
}
