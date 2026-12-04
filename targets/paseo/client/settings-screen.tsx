import { type PluginSurfaceProps, useSettings } from "@getpaseo/plugin/client";
import {
  ScrollView,
  SettingsAction,
  SettingsCard,
  SettingsRow,
  SettingsSection,
  SettingsSelect,
  SettingsSwitch,
} from "@getpaseo/plugin/client/ui";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { falloutSettings } from "../shared/settings";
import {
  DEFAULT_PREFERENCES,
  getPreferences,
  replacePreferences,
  subscribePreferences,
  updatePreferences,
  type BackdropIntensity,
  type FalloutPreferences,
} from "./preferences";

const INTENSITY_OPTIONS: readonly { label: string; value: BackdropIntensity }[] = [
  { label: "Subtle (low distraction)", value: "subtle" },
  { label: "Balanced (default)", value: "balanced" },
  { label: "Immersive (vivid HUD)", value: "immersive" },
];

export function FalloutSettingsScreen({ theme, layout }: PluginSurfaceProps) {
  const settings = useSettings(falloutSettings);
  const [prefs, setPrefs] = useState<FalloutPreferences>(() => getPreferences());

  useEffect(() => subscribePreferences(setPrefs), []);

  useEffect(() => {
    if (settings.status === "ready") {
      replacePreferences(settings.values as FalloutPreferences);
    }
  }, [settings.status, settings.status === "ready" ? settings.values : null]);

  const commit = (patch: Partial<FalloutPreferences>) => {
    const next = updatePreferences(patch);
    if (settings.status === "ready") {
      void settings.save({ ...next }, settings.revision);
    }
  };

  const resetAll = () => {
    updatePreferences(DEFAULT_PREFERENCES);
    if (settings.status === "ready") {
      void settings.reset();
    }
  };

  const padding = layout.compact ? 16 : 24;
  const isNative = layout.platform !== "web";
  const saveError = settings.saveError ?? (settings.status === "error" ? settings.error : null);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.surface0 }}
      contentContainerStyle={{ padding, gap: 20 }}
    >
      <View style={{ maxWidth: 680, width: "100%", alignSelf: "center", gap: 20 }}>
        <SettingsSection
          title="Ambient Backdrop (Desktop & Web)"
          info="Renders a theme-matched procedural Canvas scene behind transparent chat panels. Automatically pauses when hidden or idle."
        >
          <SettingsCard>
            <SettingsSwitch
              label="Procedural backdrop"
              hint={
                isNative
                  ? "Desktop & web only — mobile apps use the Fallout color palette."
                  : "Wasteland CRT oscilloscope / Mojave contour map / Vault 33 sonar radar."
              }
              value={prefs.backdropEnabled}
              disabled={isNative}
              onValueChange={(backdropEnabled) => commit({ backdropEnabled })}
            />
            <SettingsSelect
              label="Backdrop intensity"
              hint="Controls contrast and opacity of the animated scene."
              value={prefs.backdropIntensity}
              options={INTENSITY_OPTIONS}
              disabled={isNative || !prefs.backdropEnabled}
              onValueChange={(backdropIntensity) => commit({ backdropIntensity })}
            />
          </SettingsCard>
        </SettingsSection>

        <SettingsSection title="Window Chrome & Typography">
          <SettingsCard>
            <SettingsSwitch
              label="CRT scanlines & refresh beam"
              hint="Draws scanlines and the slow phosphor sweep on Wasteland Dark."
              value={prefs.scanlinesEnabled}
              disabled={isNative}
              onValueChange={(scanlinesEnabled) => commit({ scanlinesEnabled })}
            />
            <SettingsSwitch
              label="Theme typography"
              hint="Use terminal monospace (Wasteland Dark), field serif (Wasteland Light), or condensed sans (Vault 33)."
              value={prefs.fontOverride}
              disabled={isNative}
              onValueChange={(fontOverride) => commit({ fontOverride })}
            />
          </SettingsCard>
        </SettingsSection>

        <SettingsSection title="Pip-Boy Audio Cue">
          <SettingsCard>
            <SettingsSwitch
              label="Turn-completion chirp"
              hint="Plays a subtle 120ms two-tone Pip-Boy beep when an agent finishes a turn."
              value={prefs.soundEnabled}
              onValueChange={(soundEnabled) => commit({ soundEnabled })}
            />
          </SettingsCard>
        </SettingsSection>

        <SettingsSection title="Sync & Reset">
          <SettingsCard>
            <SettingsRow
              label="Active theme note"
              hint="Chrome and backdrop rules activate only when one of the four Fallout themes is selected in Appearance."
              error={saveError}
            />
            <SettingsAction
              label="Restore defaults"
              hint="Reset backdrop, scanlines, typography, and audio options."
              actionLabel="Reset"
              onPress={resetAll}
            />
          </SettingsCard>
        </SettingsSection>
      </View>
    </ScrollView>
  );
}
