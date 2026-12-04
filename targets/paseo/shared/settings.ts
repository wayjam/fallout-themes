// Shared Zod contracts for Fallout Themes settings persistence and turn-cue events.
import { defineSettings, defineSubscription } from "@getpaseo/plugin";
import { z } from "zod";

export const BackdropIntensitySchema = z.enum(["subtle", "balanced", "immersive"]);

export const FalloutSettingsSchema = z.object({
  backdropEnabled: z.boolean().default(true),
  backdropIntensity: BackdropIntensitySchema.default("balanced"),
  scanlinesEnabled: z.boolean().default(true),
  fontOverride: z.boolean().default(true),
  soundEnabled: z.boolean().default(false),
});

export type FalloutSettingsValues = z.output<typeof FalloutSettingsSchema>;

export const falloutSettings = defineSettings({
  id: "fallout-themes",
  scope: "host",
  version: 1,
  schema: FalloutSettingsSchema,
});

export const turnCueSubscription = defineSubscription({
  name: "fallout.turn-cue",
  input: z.object({}),
  event: z.object({
    status: z.string(),
  }),
});
