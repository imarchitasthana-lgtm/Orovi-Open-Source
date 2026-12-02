/**
 * Orovi — analytics / `derive-scores.ts`.
 *
 * Builds the 4 `PersonalScore` instances (Focus, Momentum,
 * Consistency, Capture) from typed per-pillar inputs.
 *
 * Pure & deterministic:
 *   - never calls Date.now(); consumers inject `now`.
 *   - never imports other derivers; composition lives in the caller.
 *   - calibration anchor: SCORE_ANCHOR_STEADY = 67 (mirrors
 *     `lib/goals/derive-momentum.ts`'s 1-cadence-per-week anchor).
 *
 * Limits:
 *   - focus_pct ∈ [0,1]
 *   - completion_pct ∈ [0,1]
 *   - capture baseline = 3 notes per week (clamped at 0..1.5)
 *   - velocity (for Momentum) is already 0..100 — pass through.
 *
 * Trend derivation (consistent across the four):
 *   - delta = current - previous
 *   - rising  when delta > +5
 *   - stalling when delta < -5
 *   - steady  otherwise
 */

import {
  ANALYTICS_PRIVACY_STATEMENT,
  ANALYTICS_PROPOSED_THRESHOLD,
  GROWTH_DIMENSION_KICKER,
  GROWTH_DIMENSION_LEAD_QUESTION,
  GROWTH_DIMENSION_LABEL,
  SCORE_ANCHOR_STEADY,
  SCORE_BAND_LABEL,
  SCORE_BAND_THRESHOLDS,
  type GrowthDimension,
  type PersonalScore,
  type PersonalScoresBundle,
  type ScoreBand,
  type TrendDirection,
} from "./types";

export interface FocusScoreInputs {
  window_label: string;
  comparison_label: string;
  focus_pct: number;
  focus_pct_prev: number;
  overload_days: number;
  /** How many focus blocks existed (used for confidence). */
  focus_blocks: number;
  trendline?: ReadonlyArray<number>;
}

export interface MomentumScoreInputs {
  window_label: string;
  comparison_label: string;
  /** 0..100 — already computed by caller (e.g. lib/goals). */
  velocity: number;
  velocity_prev: number;
  /** Completions inside window. */
  completions: number;
  completions_prev: number;
  /** Open goals count. */
  open_goals: number;
  trendline?: ReadonlyArray<number>;
}

export interface ConsistencyScoreInputs {
  window_label: string;
  comparison_label: string;
  /** Total days inside the window with at least one tracked event. */
  active_days: number;
  active_days_prev: number;
  /** Window length in days (typically 7). */
  window_days: number;
  /** Optional streak to nudge confidence up. */
  implied_streak: number;
  trendline?: ReadonlyArray<number>;
}

export interface CaptureScoreInputs {
  window_label: string;
  comparison_label: string;
  notes_this_week: number;
  notes_last_week: number;
  /** Notes without tag AND without collection. */
  orphan_count: number;
  /** Total notes in the system. */
  notes_total: number;
  /** New collections created inside the window. */
  new_collections_this_week: number;
  trendline?: ReadonlyArray<number>;
}

export interface DeriveScoresInputs {
  as_of: string;
  focus: FocusScoreInputs;
  momentum: MomentumScoreInputs;
  consistency: ConsistencyScoreInputs;
  capture: CaptureScoreInputs;
}

// ──────────────────────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────────────────────

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

function clamp100(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function bandForScore(value: number): ScoreBand {
  for (const t of SCORE_BAND_THRESHOLDS) {
    if (value >= t.min && value < t.max) return t.band;
  }
  // SCORE_BAND_THRESHOLDS covers 0..101; fallback to quiet_lately.
  return "quiet_lately";
}

function deriveTrend(
  current: number,
  previous: number,
): TrendDirection {
  if (!Number.isFinite(previous)) return "steady";
  const delta = current - previous;
  if (delta > 5) return "rising";
  if (delta < -5) return "stalling";
  return "steady";
}

function ratioPct(value01: number): string {
  return `${Math.round(clamp01(value01) * 100)}%`;
}

function changePct(current: number, previous: number): number | null {
  if (!Number.isFinite(previous) || previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

// ──────────────────────────────────────────────────────────────────────────
// Per-dimension scorers
// ──────────────────────────────────────────────────────────────────────────

function scoreFocus(input: FocusScoreInputs): PersonalScore {
  const focusPct = clamp01(input.focus_pct);
  const prevFocusPct = clamp01(input.focus_pct_prev);
  // Base = share of week in focus * 100 → 27 % → 27 pts.
  let value = focusPct * 100;
  // Bonus for low overload days (1 overload → small bump, 0 → +6).
  const overloadBonus = Math.max(0, 4 - input.overload_days);
  value += overloadBonus;
  const rounded = clamp100(value);

  // Confidence: rises with at least 3 focus blocks in the window.
  const confidence = clamp01(
    Math.min(0.95, 0.35 + Math.min(1, input.focus_blocks / 3) * 0.6),
  );

  return {
    dimension: "focus",
    value: rounded,
    band: bandForScore(rounded),
    band_label: SCORE_BAND_LABEL[bandForScore(rounded)],
    trend: deriveTrend(focusPct, prevFocusPct),
    evidence: {
      kind: "ratio_pct",
      observed: focusPct,
      observed_label: `${ratioPct(focusPct)} of the week blocked for focus`,
      window_label: input.window_label,
      previous: prevFocusPct,
      comparison_label: input.comparison_label,
      change_pct: changePct(focusPct, prevFocusPct),
      change_direction: deriveTrend(focusPct, prevFocusPct),
    },
    label: GROWTH_DIMENSION_LABEL.focus,
    explanation: `${GROWTH_DIMENSION_KICKER.focus}. Lead question: ${GROWTH_DIMENSION_LEAD_QUESTION.focus}`,
    confidence,
    trendline: input.trendline,
  };
}

function scoreMomentum(input: MomentumScoreInputs): PersonalScore {
  // Caller already supplies a calibrated 0..100 velocity; pass through.
  const velocity = clamp100(input.velocity);
  const velocityPrev = clamp100(input.velocity_prev);
  const rounded = clamp100(velocity);

  // Confidence: rises with completions + open goals present.
  // Below 0.4 → "Proposed" badge renders.
  const completionFactor = clamp01(input.completions / 4);
  const openGoalFactor = clamp01(input.open_goals / 3);
  const confidence = clamp01(
    0.25 + completionFactor * 0.4 + openGoalFactor * 0.35,
  );

  return {
    dimension: "momentum",
    value: rounded,
    band: bandForScore(rounded),
    band_label: SCORE_BAND_LABEL[bandForScore(rounded)],
    trend: deriveTrend(velocity, velocityPrev),
    evidence: {
      kind: "absolute_count",
      observed: input.completions,
      observed_label: `${input.completions} milestone completion${
        input.completions === 1 ? "" : "s"
      } across ${input.open_goals} active goal${
        input.open_goals === 1 ? "" : "s"
      }`,
      window_label: input.window_label,
      previous: input.completions_prev,
      comparison_label: input.comparison_label,
      change_pct: changePct(input.completions, input.completions_prev),
      change_direction: deriveTrend(velocity, velocityPrev),
    },
    label: GROWTH_DIMENSION_LABEL.momentum,
    explanation: `${GROWTH_DIMENSION_KICKER.momentum}. Lead question: ${GROWTH_DIMENSION_LEAD_QUESTION.momentum}`,
    confidence,
    trendline: input.trendline,
  };
}

function scoreConsistency(input: ConsistencyScoreInputs): PersonalScore {
  const safeWindow = Math.max(1, input.window_days);
  const ratio = clamp01(input.active_days / safeWindow);
  let value = ratio * 100;
  // Two-sentence streak (>= 7 implicit days) nudges the value up.
  if (input.implied_streak >= 7) value += 6;
  const rounded = clamp100(value);

  // Confidence: high — rhythm signals are dense.
  const confidence = clamp01(
    0.5 + Math.min(1, input.active_days / Math.min(7, safeWindow)) * 0.45,
  );

  return {
    dimension: "consistency",
    value: rounded,
    band: bandForScore(rounded),
    band_label: SCORE_BAND_LABEL[bandForScore(rounded)],
    trend: deriveTrend(ratio, clamp01(input.active_days_prev / safeWindow)),
    evidence: {
      kind: "tempo",
      observed: input.active_days,
      observed_label: `${input.active_days} of ${safeWindow} days with journal + completion`,
      window_label: input.window_label,
      previous: input.active_days_prev,
      comparison_label: input.comparison_label,
      change_pct: changePct(input.active_days, input.active_days_prev),
      change_direction: deriveTrend(ratio, clamp01(input.active_days_prev / safeWindow)),
    },
    label: GROWTH_DIMENSION_LABEL.consistency,
    explanation: `${GROWTH_DIMENSION_KICKER.consistency}. Lead question: ${GROWTH_DIMENSION_LEAD_QUESTION.consistency}`,
    confidence,
    trendline: input.trendline,
  };
}

function scoreCapture(input: CaptureScoreInputs): PersonalScore {
  // Baseline = 3 notes/week → ratio (clamped at 0..1.5 → 0..100).
  const baseline = 3;
  const ratio = clamp01((input.notes_this_week / baseline) || 0);
  let value = ratio * 100;
  // Penalty for orphans — small but visible (≤ 10 pts).
  const orphanPenalty = Math.min(10, input.orphan_count * 2);
  value -= orphanPenalty;
  // Bonus for new collections this week.
  value += Math.min(8, input.new_collections_this_week * 4);
  const rounded = clamp100(value);

  // Confidence: rises with corpus size — fewer notes = wider uncertainty.
  const corpusFactor = clamp01(input.notes_total / 30);
  const confidence = clamp01(0.3 + corpusFactor * 0.6);

  return {
    dimension: "capture",
    value: rounded,
    band: bandForScore(rounded),
    band_label: SCORE_BAND_LABEL[bandForScore(rounded)],
    trend: deriveTrend(input.notes_this_week, input.notes_last_week),
    evidence: {
      kind: "completion_rate",
      observed: input.notes_this_week,
      observed_label: `${input.notes_this_week} note${
        input.notes_this_week === 1 ? "" : "s"
      } captured — ${ratioPct(ratio)} of the ${baseline}/week baseline`,
      window_label: input.window_label,
      previous: input.notes_last_week,
      comparison_label: input.comparison_label,
      change_pct: changePct(input.notes_this_week, input.notes_last_week),
      change_direction: deriveTrend(input.notes_this_week, input.notes_last_week),
    },
    label: GROWTH_DIMENSION_LABEL.capture,
    explanation: `${GROWTH_DIMENSION_KICKER.capture}. Lead question: ${GROWTH_DIMENSION_LEAD_QUESTION.capture}`,
    confidence,
    trendline: input.trendline,
  };
}

// ──────────────────────────────────────────────────────────────────────────
// Public entry point
// ──────────────────────────────────────────────────────────────────────────

/**
 * Build the full `PersonalScoresBundle` from typed per-pillar inputs.
 * Returns a structurally-validated bundle ready for UI rendering.
 */
export function derivePersonalScores(inputs: DeriveScoresInputs): PersonalScoresBundle {
  const focus = scoreFocus(inputs.focus);
  const momentum = scoreMomentum(inputs.momentum);
  const consistency = scoreConsistency(inputs.consistency);
  const capture = scoreCapture(inputs.capture);

  return {
    scores: { focus, momentum, consistency, capture },
    as_of: inputs.as_of,
    window_label: inputs.focus.window_label,
    privacy_statement: ANALYTICS_PRIVACY_STATEMENT,
    proposed_threshold: ANALYTICS_PROPOSED_THRESHOLD,
  };
}

/** Convenience: pick just `value` for one dimension. */
export function scoreValueFor(
  bundle: PersonalScoresBundle,
  dimension: GrowthDimension,
): number {
  return bundle.scores[dimension]?.value ?? 0;
}

/** Convenience: was the velocity below the steady anchor? */
export function isVelocityQuiet(bundle: PersonalScoresBundle): boolean {
  return bundle.scores.momentum.value < SCORE_ANCHOR_STEADY;
}

/** Exposed only for tests. */
export const __testables = {
  derivePersonalScores,
  scoreFocus,
  scoreMomentum,
  scoreConsistency,
  scoreCapture,
  bandForScore,
  deriveTrend,
  clamp01,
  clamp100,
  ratioPct,
  changePct,
  isVelocityQuiet,
};
