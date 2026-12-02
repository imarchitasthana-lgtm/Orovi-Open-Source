import type { MemorySuggestion } from "./types";

/**
 * Orovi — memory suggestion queue.
 *
 * Pure, deterministic. Filters down to pending suggestions and
 * orders them so the most consequential proposals surface first.
 * Approve / reject actions don't belong here — those mutations
 * live in the upstream privacy API.
 *
 * Calibration anchors (matched by tests):
 *   filter — only status === "pending".
 *   sort   — suggested_importance desc → created_at desc (newest first).
 *   cap    — MAX_SUGGESTIONS so the dashboard strip stays calm.
 */

const MAX_SUGGESTIONS = 6;

export function derivePendingSuggestions(
  queue: MemorySuggestion[],
): MemorySuggestion[] {
  return queue
    .filter((s) => s.status === "pending")
    .sort(byImportanceThenRecency)
    .slice(0, MAX_SUGGESTIONS);
}

function byImportanceThenRecency(a: MemorySuggestion, b: MemorySuggestion): number {
  if (a.suggested_importance !== b.suggested_importance) {
    return b.suggested_importance - a.suggested_importance;
  }
  const aMs = isoMs(a.created_at);
  const bMs = isoMs(b.created_at);
  return bMs - aMs;
}

function isoMs(iso: string): number {
  const ms = new Date(iso).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

export const __testables = {
  derivePendingSuggestions,
  MAX_SUGGESTIONS,
};
