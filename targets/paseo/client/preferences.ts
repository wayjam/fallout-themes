// Client-side appearance preferences for Fallout Themes.
// Stored locally in Step 1 so the chrome and Canvas backdrop react immediately without a
// daemon round-trip; Step 2 syncs these same keys through Paseo's defineSettings.

export type BackdropIntensity = "subtle" | "balanced" | "immersive";

export interface FalloutPreferences {
  backdropEnabled: boolean;
  backdropIntensity: BackdropIntensity;
  scanlinesEnabled: boolean;
  fontOverride: boolean;
  soundEnabled: boolean;
}

export const DEFAULT_PREFERENCES: FalloutPreferences = {
  backdropEnabled: true,
  backdropIntensity: "balanced",
  scanlinesEnabled: true,
  fontOverride: true,
  soundEnabled: false,
};

const STORAGE_KEY = "fallout-themes.preferences.v1";

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function getStorage(): StorageLike | undefined {
  const host = globalThis as { localStorage?: StorageLike };
  return host.localStorage;
}

function normalize(raw: unknown): FalloutPreferences {
  if (typeof raw !== "object" || raw === null) return { ...DEFAULT_PREFERENCES };
  const record = raw as Record<string, unknown>;
  const intensity = record.backdropIntensity;
  return {
    backdropEnabled:
      typeof record.backdropEnabled === "boolean"
        ? record.backdropEnabled
        : DEFAULT_PREFERENCES.backdropEnabled,
    backdropIntensity:
      intensity === "subtle" || intensity === "balanced" || intensity === "immersive"
        ? intensity
        : DEFAULT_PREFERENCES.backdropIntensity,
    scanlinesEnabled:
      typeof record.scanlinesEnabled === "boolean"
        ? record.scanlinesEnabled
        : DEFAULT_PREFERENCES.scanlinesEnabled,
    fontOverride:
      typeof record.fontOverride === "boolean"
        ? record.fontOverride
        : DEFAULT_PREFERENCES.fontOverride,
    soundEnabled:
      typeof record.soundEnabled === "boolean"
        ? record.soundEnabled
        : DEFAULT_PREFERENCES.soundEnabled,
  };
}

let current: FalloutPreferences = loadInitial();
const listeners = new Set<(prefs: FalloutPreferences) => void>();

function loadInitial(): FalloutPreferences {
  try {
    const raw = getStorage()?.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    return normalize(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function getPreferences(): FalloutPreferences {
  return current;
}

export function updatePreferences(patch: Partial<FalloutPreferences>): FalloutPreferences {
  current = normalize({ ...current, ...patch });
  try {
    getStorage()?.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage quota or private-mode errors.
  }
  for (const listener of listeners) listener(current);
  return current;
}

export function replacePreferences(next: FalloutPreferences): void {
  current = normalize(next);
  try {
    getStorage()?.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage errors.
  }
  for (const listener of listeners) listener(current);
}

export function subscribePreferences(listener: (prefs: FalloutPreferences) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function cycleBackdropIntensity(): BackdropIntensity {
  const order: readonly BackdropIntensity[] = ["subtle", "balanced", "immersive"];
  const next = order[(order.indexOf(current.backdropIntensity) + 1) % order.length]!;
  updatePreferences({ backdropEnabled: true, backdropIntensity: next });
  return next;
}
