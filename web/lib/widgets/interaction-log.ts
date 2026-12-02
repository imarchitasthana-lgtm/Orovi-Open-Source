/**
 * Orovi — Widget interaction log.
 *
 * Lightweight timestamped log of widget interactions. Lives in its
 * own localStorage key, separate from `DashboardState`, so each
 * click does NOT trigger a full reducer cycle + dashboard write.
 *
 * `deriveAdaptationsFromLog` is the read side: given the active
 * workspace's widget list, it returns stale candidates (no
 * interaction in N days) for Phase-B smart-adaptation nudges.
 *
 * Phase-2 evolution: sync this log via the same outbox-as-deltas
 * pattern used by the workspace sync.
 */

import type { WidgetInstance } from "./types";

export const INTERACTION_LOG_STORAGE_KEY = "orovi.dashboard.interactions.v1";
export const INTERACTION_LOG_RETENTION_DAYS = 90;

export interface InteractionEntry {
  /** ISO timestamp of the click. */
  at: string;
  /** Widget id this interaction was for. */
  widgetId: string;
  /** Optional ancestor kind — useful for cross-pillar aggregation. */
  kind?: WidgetInstance["kind"];
}

export interface InteractionLog {
  entries: InteractionEntry[];
  schemaVersion: number;
}

export const INTERACTION_LOG_SCHEMA_VERSION = 1;

export function createEmptyInteractionLog(): InteractionLog {
  return { entries: [], schemaVersion: INTERACTION_LOG_SCHEMA_VERSION };
}

export function pruneInteractionLog(
  log: InteractionLog,
  now: Date = new Date(),
): InteractionLog {
  const cutoff = now.getTime() - INTERACTION_LOG_RETENTION_DAYS * 24 * 60 * 60 * 1000;
  return {
    entries: log.entries.filter((entry) => new Date(entry.at).getTime() >= cutoff),
    schemaVersion: INTERACTION_LOG_SCHEMA_VERSION,
  };
}

/**
 * Record an interaction. Idempotent within a 250ms window — repeated
 * clicks on the same widget in quick succession are folded to one
 * entry to avoid log noise.
 */
export function recordInteraction(
  log: InteractionLog,
  entry: InteractionEntry,
  now: Date = new Date(),
): InteractionLog {
  const last = log.entries[log.entries.length - 1];
  if (
    last &&
    last.widgetId === entry.widgetId &&
    Math.abs(new Date(entry.at).getTime() - new Date(last.at).getTime()) < 250
  ) {
    return {
      ...log,
      entries: [
        ...log.entries.slice(0, -1),
        { ...entry },
      ],
    };
  }
  // Bound to a maximum so the log can't grow without limit.
  const next = [...log.entries, entry].slice(-512);
  void now;
  return { ...log, entries: next };
}

/* ---------------------------------------------------------------- *\
 * Read-side: smart adaptation
 *
 * deriveAdaptationsFromLog returns widget ids that have not been
 * interacted with within `windowDays`. Hidden widgets are always
 * skipped. The Phase-2 banner consumes this list.
\* ---------------------------------------------------------------- */

export interface AdaptationInput {
  recentInteractions: readonly string[];
  widgets: readonly WidgetInstance[];
  windowDays: number;
}

export interface AdaptationRecommendation {
  widgetId: string;
  reason: "stale" | "duplicated_source";
}

export function deriveAdaptationsFromLog(
  input: AdaptationInput,
): readonly AdaptationRecommendation[] {
  const recent = new Set(input.recentInteractions);
  const out: AdaptationRecommendation[] = [];
  for (const widget of input.widgets) {
    if (widget.hidden) continue;
    if (!recent.has(widget.id)) {
      out.push({ widgetId: widget.id, reason: "stale" });
    }
  }
  return out;
}

/* ---------------------------------------------------------------- *\
 * Storage — same hydration discipline as the dashboard persistence
\* ---------------------------------------------------------------- */

export function serializeInteractionLog(log: InteractionLog): string {
  return JSON.stringify(log);
}

export function parseInteractionLog(raw: string | null): InteractionLog {
  if (!raw) return createEmptyInteractionLog();
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!isPlainObject(parsed)) return createEmptyInteractionLog();
    const entries = Array.isArray((parsed as { entries?: unknown }).entries)
      ? (((parsed as { entries: unknown[] }).entries).filter(
          (entry): entry is InteractionEntry => isValidEntry(entry),
        ))
      : [];
    return {
      entries,
      schemaVersion: INTERACTION_LOG_SCHEMA_VERSION,
    };
  } catch {
    return createEmptyInteractionLog();
  }
}

function isValidEntry(value: unknown): value is InteractionEntry {
  if (!isPlainObject(value)) return false;
  const v = value as Record<string, unknown>;
  return typeof v.at === "string" && typeof v.widgetId === "string";
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
