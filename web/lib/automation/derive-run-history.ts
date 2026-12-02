/**
 * Orovi — Automation run-history deriver.
 *
 * Folds `AutomationRun[]` into BOTH:
 *
 *   1. A windowed summary (`AutomationHistorySummary`) covering the
 *      last `HISTORY_WINDOW_DAYS` of activity.
 *   2. A per-automation roll-up (`Record<automationId, Summary>`).
 *
 * The summary ignores runs outside the window; the renderer uses
 * `success_rate_pct` for the home tile and `pending_undos` for the
 * undo button affordance.
 *
 * `pending_undos` counts runs whose `undo_expires_at` is still in
 * the future AND `rollback_token` is non-null AND the run is
 * `succeeded`. We surface an "Undo" CTA on those exact runs.
 */

import { HISTORY_WINDOW_DAYS, UNDO_WINDOW_HOURS } from "./constants";
import type {
  AutomationHistorySummary,
  AutomationRun,
} from "./types";

const MS_PER_HOUR = 60 * 60 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;

export function deriveRunHistory(
  runs: AutomationRun[],
  now: Date,
): AutomationHistorySummary {
  const nowMs = now.getTime();
  const windowStart = nowMs - HISTORY_WINDOW_DAYS * MS_PER_DAY;
  const windowed = runs.filter((r) => {
    const ts = Date.parse(r.fired_at);
    return ts >= windowStart && ts <= nowMs;
  });

  let succeeded = 0;
  let partial = 0;
  let failed = 0;
  let skipped = 0;
  let lastFired: string | null = null;
  let pendingUndos = 0;
  const undoCutoff = nowMs + UNDO_WINDOW_HOURS * MS_PER_HOUR;

  for (const r of windowed) {
    if (lastFired === null || Date.parse(r.fired_at) > Date.parse(lastFired)) {
      lastFired = r.fired_at;
    }
    switch (r.status) {
      case "succeeded":
        succeeded += 1;
        if (
          r.rollback_token &&
          r.undo_expires_at &&
          Date.parse(r.undo_expires_at) >= nowMs &&
          Date.parse(r.undo_expires_at) <= undoCutoff
        ) {
          pendingUndos += 1;
        }
        break;
      case "partial":
        partial += 1;
        break;
      case "failed":
        failed += 1;
        break;
      case "skipped":
        skipped += 1;
        break;
      default: {
        const _e: never = r.status;
        void _e;
      }
    }
  }

  const total = windowed.length;
  const consideredForRate = total - skipped;
  const successRatePct =
    consideredForRate === 0 ? 0 : Math.round((succeeded / consideredForRate) * 100);

  return {
    window_days: HISTORY_WINDOW_DAYS,
    total_runs: total,
    succeeded_runs: succeeded,
    partial_runs: partial,
    failed_runs: failed,
    skipped_runs: skipped,
    success_rate_pct: successRatePct,
    last_fired_at: lastFired,
    pending_undos: pendingUndos,
  };
}

export function deriveRunHistoryByAutomation(
  runs: AutomationRun[],
  now: Date,
): Record<string, AutomationHistorySummary> {
  const groups = new Map<string, AutomationRun[]>();
  for (const r of runs) {
    const arr = groups.get(r.automation_id) ?? [];
    arr.push(r);
    groups.set(r.automation_id, arr);
  }
  const out: Record<string, AutomationHistorySummary> = {};
  for (const [id, list] of groups.entries()) {
    out[id] = deriveRunHistory(list, now);
  }
  return out;
}

export const __testables = {
  deriveRunHistory,
  deriveRunHistoryByAutomation,
  HISTORY_WINDOW_DAYS,
  UNDO_WINDOW_HOURS,
};
