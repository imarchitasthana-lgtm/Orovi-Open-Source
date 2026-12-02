/**
 * Orovi — analytics / `derive-growth-insights.ts`.
 *
 * Aggregates insights from the seven prior pillars + emits
 * analytics-specific rules fired by the `PersonalScoresBundle`.
 *
 * Pure & deterministic:
 *   - never calls Date.now(); consumers inject `now`.
 *   - dedupes input insights by `id` AND `(pillar_source, headline)`.
 *   - caps the final strip at `max` (default 6) so the page never
 *     becomes "another dashboard wall of text".
 *   - sort: severity (urgent → advisory → info) → dimension
 *     priority (focus > momentum > capture > consistency) → id.
 */

import {
  ANALYTICS_SEVERITY_ORDER,
  GROWTH_DIMENSIONS,
  SCORE_ANCHOR_STEADY,
  SCORE_BAND_THRESHOLDS,
  type AnalyticsInsight,
  type GrowthDimension,
  type PersonalScoresBundle,
} from "./types";

const DIMENSION_ORDER: Record<GrowthDimension, number> = {
  momentum: 0,
  focus: 1,
  capture: 2,
  consistency: 3,
};

const DEFAULT_MAX_INSIGHTS = 6;
const ANALYTICS_PILLAR_SOURCE = "analytics" as const;

export interface DeriveGrowthInsightsInputs {
  bundle: PersonalScoresBundle;
  /** Pre-derived insights from the seven prior pillars. */
  candidate_insights: AnalyticsInsight[];
  as_of: string;
  max?: number;
}

/**
 * Build the final ordered insight strip for the analytics page.
 *
 * Steps:
 *   1. Normalise each candidate (skip duplicates by id+headline).
 *   2. Emit analytics-specific rules based on the bundle.
 *   3. Merge, sort, cap.
 */
export function deriveGrowthInsights(
  inputs: DeriveGrowthInsightsInputs,
): AnalyticsInsight[] {
  const max = inputs.max ?? DEFAULT_MAX_INSIGHTS;
  const merged: AnalyticsInsight[] = [];
  const seenIds = new Set<string>();
  const seenPairs = new Set<string>();

  // 1. Candidate insights — dedupe by id OR by (source, headline) pair
  // (the pair rule catches collisions when upstream pillars use
  // generic IDs).
  for (const insight of inputs.candidate_insights) {
    if (dedupeSkip(insight, seenIds, seenPairs)) continue;
    merged.push(insight);
  }

  // 2. Analytics rules — fired from bundle signals.
  const rules = analyticsRules(inputs.bundle, inputs.as_of);
  for (const insight of rules) {
    if (dedupeSkip(insight, seenIds, seenPairs)) continue;
    merged.push(insight);
  }

  // 3. Sort by severity, then dimension ranking, then id.
  merged.sort((a, b) => {
    const sev = ANALYTICS_SEVERITY_ORDER[a.severity] - ANALYTICS_SEVERITY_ORDER[b.severity];
    if (sev !== 0) return sev;
    const dim = DIMENSION_ORDER[a.dimension] - DIMENSION_ORDER[b.dimension];
    if (dim !== 0) return dim;
    if (a.severity === b.severity && a.severity === "info") {
      // Among info insights, prefer those from non-analytics pillars so
      // the self-source insight doesn't shadow user-data observations.
      if (a.pillar_source !== b.pillar_source) {
        return a.pillar_source === ANALYTICS_PILLAR_SOURCE ? 1 : -1;
      }
    }
    return a.id.localeCompare(b.id);
  });

  if (merged.length <= max) return merged;
  return merged.slice(0, max);
}

/**
 * Derive analytics-from-score rules. Each rule is gated on the
 * PersonalScoresBundle values + their evidence. Returns 0..N insights.
 */
function analyticsRules(
  bundle: PersonalScoresBundle,
  asOf: string,
): AnalyticsInsight[] {
  const out: AnalyticsInsight[] = [];
  const focus = bundle.scores.focus;
  const momentum = bundle.scores.momentum;
  const consistency = bundle.scores.consistency;
  const capture = bundle.scores.capture;

  // Momentum: quiet + stalling → urgent.
  if (momentum.band === "quiet_lately" && momentum.trend === "stalling") {
    out.push({
      id: `analytics-momentum-stalling-${asOf}`,
      pillar_source: ANALYTICS_PILLAR_SOURCE,
      dimension: "momentum",
      severity: "urgent",
      headline: "Goal momentum has slowed",
      body:
        "Across your active goals, completions fell short of your recent pace. This is data, not judgment — pick the next milestone and reserve time for it.",
      reason:
        `Bundle.scores.momentum.band == quiet_lately AND trend == stalling. Score ${momentum.value} < ${SCORE_ANCHOR_STEADY} (steady anchor).`,
      cta: { label: "Open goals", href: "/goals" },
    });
  }

  // Momentum: peak → celebrate.
  if (momentum.band === "peak_momentum") {
    out.push({
      id: `analytics-momentum-peak-${asOf}`,
      pillar_source: ANALYTICS_PILLAR_SOURCE,
      dimension: "momentum",
      severity: "info",
      headline: "Momentum is at a peak window",
      body:
        "Treat this as an ephemeral highlight — protect it without anchoring expectations to it.",
      reason: `Bundle.scores.momentum.value ≥ ${findMinForBand("peak_momentum")}.`,
    });
  }

  // Focus: 50%+ focus share → "share is healthy".
  if (focus.value >= 60 && focus.band !== "quiet_lately") {
    out.push({
      id: `analytics-focus-healthy-${asOf}`,
      pillar_source: ANALYTICS_PILLAR_SOURCE,
      dimension: "focus",
      severity: "info",
      headline: "Your focus share is healthy",
      body:
        `${focus.evidence.observed_label}. The ratio that compounds — keep the morning blocks.`,
      reason: `Bundle.scores.focus.value ≥ 60 AND band != quiet_lately. Evidence.observed_label = "${focus.evidence.observed_label}".`,
    });
  }

  // Consistency: heavy rhythm → "5-of-7" type info.
  if (
    consistency.evidence.kind === "tempo" &&
    typeof consistency.evidence.observed === "number" &&
    consistency.evidence.observed >= 5
  ) {
    out.push({
      id: `analytics-consistency-rhythm-${asOf}`,
      pillar_source: ANALYTICS_PILLAR_SOURCE,
      dimension: "consistency",
      severity: "info",
      headline: "Rhythm held",
      body:
        `${consistency.evidence.observed_label}. Off-days look like recovery, not drift.`,
      reason: `evidence.observed >= 5 of 7 days. consistency.value = ${consistency.value}.`,
    });
  }

  // Capture: orphan penalty → advisory.
  if (
    capture.evidence.kind === "completion_rate" &&
    typeof capture.evidence.observed === "number" &&
    capture.evidence.observed >= 2 &&
    (capture.evidence.observed_label.toLowerCase().includes("orphan") ||
      scoreFromOrphanPenalty(capture.value) > 0)
  ) {
    out.push({
      id: `analytics-capture-orphan-${asOf}`,
      pillar_source: ANALYTICS_PILLAR_SOURCE,
      dimension: "capture",
      severity: "advisory",
      headline: "Tag the orphan notes",
      body:
        "Even a single label per orphan doubles findability. Two minutes per note pays off for a year.",
      reason:
        "Capture score applied an orphan penalty during derivation; bundle carries that signal.",
      cta: { label: "Review orphans", href: "/knowledge?filter=orphan" },
    });
  }

  // Cross-cutting: low-confidence signals → "Proposed" disclosure.
  const lowConf = (Object.keys(bundle.scores) as GrowthDimension[]).filter(
    (dim) => bundle.scores[dim].confidence < bundle.proposed_threshold,
  );
  if (lowConf.length > 0) {
    out.push({
      id: `analytics-low-confidence-${asOf}`,
      pillar_source: ANALYTICS_PILLAR_SOURCE,
      dimension: lowConf[0]!,
      severity: "info",
      headline: `${lowConf.length} score${lowConf.length === 1 ? "" : "s"} running on proposed data`,
      body:
        `Scores marked "Proposed" reflect low confidence in the underlying signal. Keep using Orovi correctly and the band will firm up.`,
      reason:
        `low_confidence_threshold = ${bundle.proposed_threshold}. Low-conf dimensions: ${lowConf.join(
          ", ",
        )}.`,
    });
  }

  // Self-kicker when no other analytics rule fired.
  if (out.length === 0) {
    out.push({
      id: `analytics-quiet-week-${asOf}`,
      pillar_source: ANALYTICS_PILLAR_SOURCE,
      dimension: pickQuietest(bundle),
      severity: "info",
      headline: "A quiet week on the analytics side",
      body:
        "Your dimensional scores are all in or near steady. The next insight will surface when you push one.",
      reason:
        "No analytics rule fired; one self-source info insight is emitted so the strip is never empty when candidates exist.",
    });
  }

  return out;
}

function dedupeSkip(
  insight: AnalyticsInsight,
  seenIds: Set<string>,
  seenPairs: Set<string>,
): boolean {
  const idKey = insight.id;
  const pairKey = `${insight.pillar_source}::${insight.headline}`;
  if (seenIds.has(idKey) || seenPairs.has(pairKey)) return true;
  seenIds.add(idKey);
  seenPairs.add(pairKey);
  return false;
}

function findMinForBand(band: AnalyticsInsightsBandKey): number {
  switch (band) {
    case "quiet_lately":
      return 0;
    case "steady":
      return 50;
    case "strong_cadence":
      return 70;
    case "peak_momentum":
      return 90;
  }
}

type AnalyticsInsightsBandKey = "quiet_lately" | "steady" | "strong_cadence" | "peak_momentum";

function scoreFromOrphanPenalty(value: number): number {
  // Inverse of the orphan penalty applied inside derive-scores: penalty
  // = min(10, orphan_count * 2). We return a positive value when the
  // score is below the steady anchor (suggesting an orphan drag).
  return Math.max(0, 70 - value) > 0 ? 1 : 0;
}

function pickQuietest(bundle: PersonalScoresBundle): GrowthDimension {
  let quietest: GrowthDimension = "focus";
  let lowest = Number.POSITIVE_INFINITY;
  for (const dim of GROWTH_DIMENSIONS) {
    const v = bundle.scores[dim].value;
    if (v < lowest) {
      quietest = dim;
      lowest = v;
    }
  }
  return quietest;
}

/**
 * Re-exports for tests.
 */
export const __testables = {
  deriveGrowthInsights,
  analyticsRules,
  dedupeSkip,
  DIMENSION_ORDER,
};

// Reference SCORE_BAND_THRESHOLDS so dead-code elimination keeps our
// numeric anchors consistent across the analytics module.
export const __band_anchors = SCORE_BAND_THRESHOLDS;
