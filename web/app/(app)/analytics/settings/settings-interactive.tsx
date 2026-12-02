"use client";

import { useState } from "react";

import { AnalyticsSettingsCard } from "@/components/analytics/analytics-settings-card";
import { DEFAULT_ANALYTICS_PREFS, type AnalyticsPreferences } from "@/lib/analytics";
import { readStored, writeStored } from "@/lib/utils/storage";

/**
 * Analytics settings — the user's own local preference toggles,
 * persisted to localStorage. The previous implementation kept the
 * state in memory and "saved" by logging to the console.
 */

const STORAGE_KEY = "aroha:analytics:preferences.v1";

function load(): AnalyticsPreferences {
  const stored = readStored<AnalyticsPreferences>(STORAGE_KEY);
  if (stored.length === 0) return { ...DEFAULT_ANALYTICS_PREFS };
  const last = stored[stored.length - 1];
  return { ...DEFAULT_ANALYTICS_PREFS, ...last };
}

export function SettingsInteractive() {
  const [prefs, setPrefs] = useState<AnalyticsPreferences>(load);

  return (
    <div className="space-y-6">
      <AnalyticsSettingsCard
        prefs={prefs}
        onChange={(next) => {
          setPrefs(next);
          writeStored(STORAGE_KEY, [next]);
        }}
      />
      <p className="text-xs leading-relaxed text-muted-foreground">
        Preferences are saved on this device only and apply to how
        Aroha&apos;s analytics layer surfaces growth signals.
      </p>
    </div>
  );
}
