import type { QuietWork, QuietWorkEntry } from "./types";
import { NOTIFICATION_KIND_LABEL } from "./types";

/**
 * Orovi — quiet intelligence log composer.
 *
 * Pure, deterministic. Aggregates silent-work entries into the
 * "Today's quiet work" surface. This is the billing page for
 * Orovi's silent activity — the user can audit what their
 * assistant did on their behalf without being interrupted.
 *
 * Quiet work NEVER badges the bell. Users see it only when they
 * open the inbox footer or the Settings > Quiet work page.
 *
 * Output is conservatively sorted (newest first) and capped at
 * 12 entries per page.
 */

const QUIET_WORK_HEADLINE_THRESHOLDS = {
  busy: 5,
  light: 1,
};

export interface QuietWorkInputs {
  entries: QuietWorkEntry[];
  now: Date;
}

export function deriveQuietWork(inputs: QuietWorkInputs): QuietWork {
  const sorted = inputs.entries
    .slice()
    .sort((a, b) => b.occurred_at.getTime() - a.occurred_at.getTime());
  const capped = sorted.slice(0, 12);
  return {
    generated_at: inputs.now,
    headline: composeHeadline(capped.length),
    entries: capped,
    count: capped.length,
  };
}

function composeHeadline(count: number): string {
  if (count >= QUIET_WORK_HEADLINE_THRESHOLDS.busy) {
    return "Quiet intelligence at work — busy day behind the scenes.";
  }
  if (count >= QUIET_WORK_HEADLINE_THRESHOLDS.light) {
    return "Quiet intelligence at work.";
  }
  return "Quiet intelligence resting — nothing to share today.";
}

export function summarizeQuietWorkKind(kind: QuietWorkEntry["kind"]): string {
  switch (kind) {
    case "silent_review_prepared":
      return "Drafted a weekly review from recent journal entries.";
    case "conflict_detected":
      return "Resolved a calendar conflict during a quiet window.";
    case "priority_updated":
      return "Resequenced tasks based on recent signals.";
    case "weekly_review_drafted":
      return "Outlined your weekly review.";
    case "connection_discovered":
      return "Found a connection across notes you're keeping.";
    case "memory_consolidated":
      return "Merged fragments into one durable memory.";
    default:
      return NOTIFICATION_KIND_LABEL.system;
  }
}

export const __testables = {
  deriveQuietWork,
  composeHeadline,
  summarizeQuietWorkKind,
};
