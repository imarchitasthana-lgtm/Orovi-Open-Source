import {
  HISTORY_WINDOW,
  QUALITY_TO_BREAK_MIN,
  QUALITY_TO_NEXT_DURATION_MIN,
} from "./constants";
import type {
  CompletedSession,
  FocusSessionInputs,
  SessionQuality,
  SessionQualityReport,
} from "./types";

/**
 * Orovi — Session quality report.
 *
 * Pure. Given a single completed session + the recent history, returns:
 *
 *   - recommended_next_duration_minutes
 *   - recommended_break_minutes
 *   - consistency_delta_pct (0–100)
 *
 * `consistency_delta_pct` is the signed delta between today's session
 * rating and the recent 6-session average:
 *   - positive → today's session outperformed the average
 *   - negative → it underperformed
 *   - 0        → exactly on pace
 *
 * Math anchors (matched by tests):
 *   HISTORY_WINDOW = 6
 *   QUALITY_TO_NEXT_DURATION_MIN = { flow: 120, productive: 90, scattered: 45, stuck: 25 }
 *   QUALITY_TO_BREAK_MIN = { flow: 20, productive: 15, scattered: 25, stuck: 30 }
 */

const ENERGY_WEIGHT: Record<CompletedSession["reflection"]["energy_after"], number> = {
  energized: 1.0,
  steady: 0.85,
  drained: 0.7,
};

const isProductiveOrBetter = (quality: SessionQuality): boolean =>
  quality === "flow" || quality === "productive";

/**
 * Build the report. Pure; deterministic.
 */
export function deriveSessionQuality(
  session: CompletedSession,
  inputs: FocusSessionInputs,
): SessionQualityReport {
  const recent = inputs.recentSessions
    .filter(
      (s): s is CompletedSession =>
        s.state === "completed" && s.id !== session.id,
    )
    .slice(-HISTORY_WINDOW);

  const recentShare = recent.length
    ? recent.filter((s) => isProductiveOrBetter(s.reflection.quality)).length /
      recent.length
    : 0;
  const todayShare = isProductiveOrBetter(session.reflection.quality) ? 1 : 0;
  const rawDelta = todayShare - recentShare;
  const scaledDelta = rawDelta * 100 * ENERGY_WEIGHT[session.reflection.energy_after];

  return {
    session,
    recommended_next_duration_minutes:
      QUALITY_TO_NEXT_DURATION_MIN[session.reflection.quality],
    recommended_break_minutes: QUALITY_TO_BREAK_MIN[session.reflection.quality],
    consistency_delta_pct: Math.round(scaledDelta),
  };
}

export const __testables = {
  deriveSessionQuality,
  HISTORY_WINDOW,
};
