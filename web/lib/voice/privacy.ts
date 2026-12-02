/**
 * Orovi — Voice privacy.
 *
 * Owns the closed-set of preferences + the deletable history.
 * The voice layer never persists to long-term storage without the
 * `storeTranscripts` flag being true; retention is enforced at add
 * time by `addHistoryEntry` so the UI cannot end up with stale
 * transcripts older than the configured window.
 *
 * Privacy chips (`microphone`, `transcripts`, `local-models`) are
 * derived from these preferences + the existing
 * `lib/api/privacy.ts` permission set. The hook
 * `use-voice-privacy` is a thin wrapper around these helpers.
 */

import type {
  VoiceHistoryEntry,
  VoiceLocale,
  VoicePrivacyPreferences,
} from "./types";

export const DEFAULT_VOICE_PRIVACY: VoicePrivacyPreferences = {
  storeTranscripts: true,
  preferLocal: false,
  retentionDays: 30,
};

export const SUPPORTED_LOCALES: readonly VoiceLocale[] = [
  "auto",
  "en-US",
  "en-GB",
  "es-ES",
  "fr-FR",
  "de-DE",
  "ja-JP",
  "zh-CN",
] as const;

/** Add (and prune) a single entry. Pure — returns the new history array. */
export function addHistoryEntry(
  current: readonly VoiceHistoryEntry[],
  entry: VoiceHistoryEntry,
  prefs: VoicePrivacyPreferences = DEFAULT_VOICE_PRIVACY,
): VoiceHistoryEntry[] {
  const next = [entry, ...current];
  return pruneHistory(next, prefs);
}

/** Drop entries older than `prefs.retentionDays`. 0 = forever. */
export function pruneHistory(
  current: readonly VoiceHistoryEntry[],
  prefs: VoicePrivacyPreferences,
): VoiceHistoryEntry[] {
  if (!prefs.storeTranscripts) return [];
  if (prefs.retentionDays <= 0) return [...current];
  const cutoff = Date.now() - prefs.retentionDays * 24 * 60 * 60 * 1000;
  return current.filter((entry) => {
    const t = new Date(entry.committedAt).getTime();
    return Number.isFinite(t) ? t >= cutoff : true;
  });
}

export function deleteHistoryEntry(
  current: readonly VoiceHistoryEntry[],
  id: string,
): VoiceHistoryEntry[] {
  return current.filter((entry) => entry.id !== id);
}

export function clearHistory(): VoiceHistoryEntry[] {
  return [];
}

/** Predicate the settings UI uses to drive its chips. */
export function satisfiesPolicy(
  prefs: VoicePrivacyPreferences,
  intent: "storeTranscripts" | "preferLocal",
): boolean {
  if (intent === "storeTranscripts") return prefs.storeTranscripts;
  return prefs.preferLocal;
}

/** Friendly summary copy for the privacy card. */
export function summarizePrivacyPolicy(
  prefs: VoicePrivacyPreferences,
): string {
  if (!prefs.storeTranscripts) {
    return "Orovi voice history is not stored when this preference is applied. Your browser’s speech provider may process audio separately.";
  }
  if (prefs.preferLocal) {
    return "On-device speech is preferred where supported, but your browser may use a remote speech provider. Stored transcripts follow your history settings.";
  }
  return prefs.retentionDays === 0
    ? "Orovi voice history has no automatic expiry until you clear it. Provider retention is separate."
    : `Orovi voice history is pruned using a ${prefs.retentionDays} day window when history updates. Provider retention is separate.`;
}
