"use client";

import { useCallback, useState } from "react";

import { readStored, writeStored } from "@/lib/utils/storage";
import type {
  AmbientAudio,
  AmbientVariant,
  DurationPresetMinutes,
  FocusMode,
  FocusPreferences,
} from "@/lib/focus/types";
import { DEFAULT_DURATION_MINUTES } from "@/lib/focus/constants";

/**
 * Aroha — focus preferences.
 *
 * Focus defaults (duration, mode, ambient, quiet hours) are the user's
 * own device-level settings, so they live in localStorage — real,
 * explicit user choices with no server round-trip and no seeded
 * sample values. The previous implementation rendered `SAMPLE_*`
 * preferences and pretended to persist them by firing an event nobody
 * listened to.
 */

const STORAGE_KEY = "aroha:focus:preferences.v1";

const MODES: readonly FocusMode[] = ["deep_work", "creative", "learning", "planning", "custom"];
const AMBIENTS: readonly AmbientVariant[] = ["library", "forest", "void"];
const AUDIOS: readonly AmbientAudio[] = ["none", "rain", "coffee_shop", "ocean"];

const DEFAULT_PREFERENCES: FocusPreferences = {
  default_duration_minutes: DEFAULT_DURATION_MINUTES,
  default_mode: "deep_work",
  default_ambient_variant: "library",
  default_ambient_audio: "none",
  distraction_capture_enabled: true,
  sidekick_enabled: false,
  quiet_hours_start: null,
  quiet_hours_end: null,
};

function isOneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value);
}

function sanitize(value: unknown): FocusPreferences {
  if (typeof value !== "object" || value === null) return { ...DEFAULT_PREFERENCES };
  const v = value as Partial<Record<keyof FocusPreferences, unknown>>;
  const duration = v.default_duration_minutes;
  return {
    default_duration_minutes:
      typeof duration === "number" && [15, 25, 45, 90, 120, 240].includes(duration)
        ? (duration as DurationPresetMinutes)
        : DEFAULT_PREFERENCES.default_duration_minutes,
    default_mode: isOneOf(v.default_mode, MODES)
      ? v.default_mode
      : DEFAULT_PREFERENCES.default_mode,
    default_ambient_variant: isOneOf(v.default_ambient_variant, AMBIENTS)
      ? v.default_ambient_variant
      : DEFAULT_PREFERENCES.default_ambient_variant,
    default_ambient_audio: isOneOf(v.default_ambient_audio, AUDIOS)
      ? v.default_ambient_audio
      : DEFAULT_PREFERENCES.default_ambient_audio,
    distraction_capture_enabled:
      typeof v.distraction_capture_enabled === "boolean"
        ? v.distraction_capture_enabled
        : DEFAULT_PREFERENCES.distraction_capture_enabled,
    sidekick_enabled:
      typeof v.sidekick_enabled === "boolean"
        ? v.sidekick_enabled
        : DEFAULT_PREFERENCES.sidekick_enabled,
    quiet_hours_start:
      typeof v.quiet_hours_start === "string" ? v.quiet_hours_start : null,
    quiet_hours_end: typeof v.quiet_hours_end === "string" ? v.quiet_hours_end : null,
  };
}

function load(): FocusPreferences {
  const stored = readStored<FocusPreferences>(STORAGE_KEY);
  if (stored.length === 0) return { ...DEFAULT_PREFERENCES };
  return sanitize(stored[stored.length - 1]);
}

/** Read + persist the caller's focus preferences (local, explicit). */
export function useFocusPreferences() {
  const [preferences, setPreferences] = useState<FocusPreferences>(load);

  const savePreferences = useCallback((next: FocusPreferences) => {
    const clean = sanitize(next);
    setPreferences(clean);
    writeStored(STORAGE_KEY, [clean]);
  }, []);

  return { preferences, savePreferences };
}
