"use client";

import { useCallback, useEffect, useState } from "react";

import {
  DEFAULT_VOICE_PRIVACY,
  addHistoryEntry,
  clearHistory,
  deleteHistoryEntry,
  pruneHistory,
} from "@/lib/voice/privacy";
import type {
  VoiceHistoryEntry,
  VoicePrivacyPreferences,
} from "@/lib/voice/types";

/**
 * `<useVoiceHistory>` — hydration-safe voice history + preferences.
 *
 * Storage shape:
 *   - `orovi.voice.history.v1` → `VoiceHistoryEntry[]`
 *   - `orovi.voice.prefs.v1`    → `VoicePrivacyPreferences`
 *
 * The hook hydrates on mount (`useEffect`), so the first render
 * returns the defaults and never throws on the server. Subsequent
 * renders reflect the persisted state. Retention pruning happens
 * in `addHistoryEntry` so the array never grows past the user's
 * configured `retentionDays` window.
 */

const HISTORY_KEY = "orovi.voice.history.v1";
const PREFS_KEY = "orovi.voice.prefs.v1";

export interface UseVoiceHistoryReturn {
  /** Currently persisted history (pruned on every add). */
  entries: readonly VoiceHistoryEntry[];
  /** Currently persisted privacy preferences. */
  prefs: VoicePrivacyPreferences;
  /** Merge a partial preferences change. */
  setPrefs: (next: Partial<VoicePrivacyPreferences>) => void;
  /** Append a new entry; trims older entries beyond retention window. */
  add: (entry: VoiceHistoryEntry) => void;
  /** Remove a single entry by id. */
  remove: (id: string) => void;
  /** Drop the entire history. */
  clear: () => void;
}

export function useVoiceHistory(): UseVoiceHistoryReturn {
  const [entries, setEntries] = useState<VoiceHistoryEntry[]>([]);
  const [prefs, setPrefsState] =
    useState<VoicePrivacyPreferences>(DEFAULT_VOICE_PRIVACY);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const rawHistory = window.localStorage.getItem(HISTORY_KEY);
      if (rawHistory) {
        const parsed = JSON.parse(rawHistory);
        if (Array.isArray(parsed)) setEntries(parsed);
      }
      const rawPrefs = window.localStorage.getItem(PREFS_KEY);
      if (rawPrefs) {
        const parsed = JSON.parse(rawPrefs);
        setPrefsState({ ...DEFAULT_VOICE_PRIVACY, ...parsed });
      }
    } catch {
      // Ignore corrupt storage; defaults remain in effect.
    }
  }, []);

  const persistHistory = useCallback((next: VoiceHistoryEntry[]) => {
    setEntries(next);
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch {
      /* quota / private-mode — fail silent */
    }
  }, []);

  const setPrefs = useCallback(
    (next: Partial<VoicePrivacyPreferences>) => {
      setPrefsState((prev) => {
        const merged: VoicePrivacyPreferences = { ...prev, ...next };
        if (typeof window !== "undefined") {
          try {
            window.localStorage.setItem(PREFS_KEY, JSON.stringify(merged));
          } catch {
            /* fail silent */
          }
        }
        return merged;
      });
    },
    [],
  );

  const add = useCallback(
    (entry: VoiceHistoryEntry) => {
      setEntries((prev) => {
        const candidate = addHistoryEntry(prev, entry, prefs);
        // Guard: if `storeTranscripts` was just turned off, drop.
        const trimmed = pruneHistory(candidate, prefs);
        if (typeof window !== "undefined") {
          try {
            window.localStorage.setItem(HISTORY_KEY, JSON.stringify(trimmed));
          } catch {
            /* fail silent */
          }
        }
        return trimmed;
      });
    },
    [prefs],
  );

  const remove = useCallback(
    (id: string) => {
      setEntries((prev) => {
        const next = deleteHistoryEntry(prev, id);
        if (typeof window !== "undefined") {
          try {
            window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
          } catch {
            /* fail silent */
          }
        }
        return next;
      });
    },
    [],
  );

  const clear = useCallback(() => {
    persistHistory(clearHistory());
  }, [persistHistory]);

  return { entries, prefs, setPrefs, add, remove, clear };
}
