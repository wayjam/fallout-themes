// Daemon entry for Fallout Themes: persists appearance settings and forwards
// agent.turn.after events to connected clients for optional Pip-Boy audio cues.
import type { PluginServerContext, PluginSubscriptionContext } from "@getpaseo/plugin/server";
import { falloutSettings, turnCueSubscription } from "./shared/settings";

export default function contribute(server: PluginServerContext) {
  const settings = server.registerSettings(falloutSettings);
  const subscribers = new Set<PluginSubscriptionContext<{ status: string }>>();

  let soundEnabled = false;
  void settings.read().then((state) => {
    if (state.status === "ready") soundEnabled = state.values.soundEnabled;
  });
  const unsubSettings = settings.subscribe((state) => {
    if (state.status === "ready") soundEnabled = state.values.soundEnabled;
  });

  server.handle(turnCueSubscription, (_input, ctx) => {
    subscribers.add(ctx);
    ctx.signal.addEventListener("abort", () => {
      subscribers.delete(ctx);
    });
  });

  const removeTurnHook = server.addHook("agent.turn.after", async ({ outcome }) => {
    if (!soundEnabled || subscribers.size === 0) return;
    const status = outcome.kind;
    for (const sub of subscribers) {
      if (sub.signal.aborted) {
        subscribers.delete(sub);
        continue;
      }
      void sub.push({ status }).catch(() => {
        subscribers.delete(sub);
      });
    }
  });

  return () => {
    removeTurnHook();
    unsubSettings();
    subscribers.clear();
  };
}
