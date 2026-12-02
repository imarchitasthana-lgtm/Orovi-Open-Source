/**
 * Orovi — analytics / `derive-learning-analytics.ts`.
 *
 * Builds the learning analytics view-model from a flattened list of
 * notes + collections. Reuses the 3-notes-per-week baseline that
 * `lib/knowledge/derive-knowledge-insights.ts` already validates.
 *
 * Pure & deterministic:
 *   - never calls Date.now(); consumers inject `now`.
 *   - `capture_pct` is ratio against the 3/week baseline, clamped at
 *     1.5 so a heavy capture burst doesn't dominate other signals.
 *   - `orphan_count` = notes with zero tags AND null collection_id
 *     (matches the knowledge layer's "orphan" rule).
 *   - `top_tag` is the most-common tag, alphabetical tiebreak.
 *   - trend: rising when notes_this_week - notes_last_week >= 1,
 *     stalling when delta <= -1, steady otherwise.
 */

import {
  ANALYTICS_WEEK_DAYS,
  type LearningAnalytics,
  type TrendDirection,
} from "./types";

export interface NoteLite {
  id: string;
  created_at: string;
  tags: string[];
  collection_id: string | null;
}

export interface CollectionLite {
  id: string;
  created_at: string;
}

export interface DeriveLearningAnalyticsInputs {
  notes: NoteLite[];
  collections: CollectionLite[];
  as_of: string;
}

const BASELINE_NOTES_PER_WEEK = 3;
const CAPTURE_RATIO_CAP = 1.5;

/**
 * Build the LearningAnalytics view-model from typed inputs.
 */
export function deriveLearningAnalytics(
  inputs: DeriveLearningAnalyticsInputs,
): LearningAnalytics {
  const anchor = new Date(inputs.as_of).getTime();
  if (!Number.isFinite(anchor)) {
    return makeEmpty(inputs);
  }

  const thisWeekStart = anchor - ANALYTICS_WEEK_DAYS * 24 * 60 * 60 * 1000;
  const lastWeekStart = anchor - 2 * ANALYTICS_WEEK_DAYS * 24 * 60 * 60 * 1000;

  let notesThisWeek = 0;
  let notesLastWeek = 0;
  let orphanCount = 0;

  for (const note of inputs.notes) {
    const stamp = new Date(note.created_at).getTime();
    if (Number.isNaN(stamp)) continue;

    if (stamp >= thisWeekStart && stamp <= anchor) {
      notesThisWeek += 1;
    } else if (stamp >= lastWeekStart && stamp < thisWeekStart) {
      notesLastWeek += 1;
    }

    if (note.tags.length === 0 && note.collection_id === null) {
      orphanCount += 1;
    }
  }

  let newCollectionsThisWeek = 0;
  for (const col of inputs.collections) {
    const stamp = new Date(col.created_at).getTime();
    if (Number.isNaN(stamp)) continue;
    if (stamp >= thisWeekStart && stamp <= anchor) {
      newCollectionsThisWeek += 1;
    }
  }

  const capturePct = clampRatio(
    notesThisWeek / BASELINE_NOTES_PER_WEEK,
    CAPTURE_RATIO_CAP,
  );

  const top = findTopTag(inputs.notes);
  const trend: TrendDirection = deriveTrend(notesThisWeek, notesLastWeek);

  return {
    notes_total: inputs.notes.length,
    notes_this_week: notesThisWeek,
    notes_last_week: notesLastWeek,
    capture_pct: capturePct,
    new_collections_this_week: newCollectionsThisWeek,
    orphan_count: orphanCount,
    top_tag: top,
    trend,
  };
}

// ──────────────────────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────────────────────

function clampRatio(value: number, cap: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(cap, value));
}

function deriveTrend(current: number, previous: number): TrendDirection {
  if (!Number.isFinite(previous)) return "steady";
  const delta = current - previous;
  if (delta >= 1) return "rising";
  if (delta <= -1) return "stalling";
  return "steady";
}

function findTopTag(notes: NoteLite[]): { tag: string; count: number } | null {
  const counts = new Map<string, number>();
  for (const note of notes) {
    for (const raw of note.tags) {
      const key = raw.toLowerCase();
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  let best: { tag: string; count: number } | null = null;
  // Sort by count desc, then tag asc — deterministic tiebreak.
  for (const [tag, count] of counts) {
    const candidate = { tag, count };
    if (
      !best ||
      candidate.count > best.count ||
      (candidate.count === best.count && candidate.tag < best.tag)
    ) {
      best = candidate;
    }
  }
  return best;
}

function makeEmpty(inputs: DeriveLearningAnalyticsInputs): LearningAnalytics {
  return {
    notes_total: inputs.notes.length,
    notes_this_week: 0,
    notes_last_week: 0,
    capture_pct: 0,
    new_collections_this_week: 0,
    orphan_count: inputs.notes.filter(
      (n) => n.tags.length === 0 && n.collection_id === null,
    ).length,
    top_tag: null,
    trend: "steady",
  };
}

export const __testables = {
  deriveLearningAnalytics,
  clampRatio,
  deriveTrend,
  findTopTag,
  BASELINE_NOTES_PER_WEEK,
  CAPTURE_RATIO_CAP,
};
