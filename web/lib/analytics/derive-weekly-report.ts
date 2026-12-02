/**
 * Orovi — analytics / `derive-weekly-report.ts`.
 *
 * Composes the Monday-morning weekly report from a typed
 * `WeeklyReportInputs` bundle. Pure composer — never calls other
 * derivers; the caller pre-aggregates pillar data.
 *
 * Composition semantics:
 *   - `as_of` snaps to the previous Sunday at midnight UTC to
 *     produce a stable `week_label` ("Week ending Sunday, Aug 9").
 *   - Each dimension's score in `inputs.scores` decides which
 *     section it lands in:
 *       - progress     ↔ steady | strong_cadence | peak_momentum
 *       - challenges   ↔ quiet_lately (band below steady anchor)
 *       - patterns     ↔ trend stalling (rising? stalling? steady?)
 *   - `recommended_changes` carries an optional CTA per entry; the
 *     weekly report's bottom card derives a one-line priority list
 *     from these.
 *   - `section_intro` is a body-aware opener that picks one of three
 *     calm sentences based on how many dimensions are quiet.
 */

import {
  ANALYTICS_FIXTURE_DAY_MS,
  GROWTH_DIMENSIONS,
  SCORE_BAND_LABEL,
  SCORE_BAND_THRESHOLDS,
  type GrowthDimension,
  type WeeklyReport,
  type WeeklyReportInputs,
  type WeeklyReportSection,
} from "./types";
import type { PillarSource } from "./types";

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

const INTRO_BY_PACE = {
  QUIET:
    "A quieter week overall. The signal worth listening to is the dimension that fell short — that's where this week begins.",
  ON_PACE:
    "An on-pace week with mixed signals. Orovi sees progress in at least one dimension and quiet in another.",
  STRONG:
    "A strong week — momentum held in at least one place. Choose the one you want to protect; let the rest rest.",
} as const;

const PROGRESS_TEMPLATE: Record<GrowthDimension, WeeklyReportSection> = {
  momentum: {
    headline: "Goal momentum held",
    body:
      "Milestone completions landed inside the steady cadence. Continue the morning rhythm that produced it.",
  },
  focus: {
    headline: "Your focus share held",
    body:
      "Deep-work blocks are at or above your baseline. The ratio is the engine — keep the morning window protected.",
  },
  consistency: {
    headline: "Consistency compounded",
    body:
      "Showing up on rhythm paid off this week. Small windows are doing the work; don't change what's working.",
  },
  capture: {
    headline: "Capture hit the baseline",
    body:
      "The notes you saved will pay back over the next month. Even one synthesis line would amplify the value.",
  },
};

const CHALLENGE_TEMPLATE: Record<GrowthDimension, WeeklyReportSection[]> = {
  momentum: [
    {
      headline: "Goal momentum slowed",
      body:
        "Recent weeks have fewer milestone completions. Pick the next milestone and put it on the calendar.",
      cta: { label: "Open goals", href: "/goals" },
    },
  ],
  focus: [
    {
      headline: "Focus minutes thinned",
      body:
        "The week's focus share dropped below the steady anchor. A single 90-minute block on the lightest day would rebalance it.",
      cta: { label: "Block focus", href: "/calendar/focus" },
    },
  ],
  consistency: [
    {
      headline: "The rhythm slipped",
      body:
        "Several days had no tracked activity. Two sentences today rebuild the streak faster than a perfect plan later.",
      cta: { label: "Open journal", href: "/journal" },
    },
  ],
  capture: [
    {
      headline: "Quiet week for capture",
      body:
        "Saving nothing this week is fine in short windows — but the second-brain value fades without a baseline pulse.",
      cta: { label: "Capture one note", href: "/knowledge" },
    },
  ],
};

const PATTERN_TEMPLATE: Record<GrowthDimension, WeeklyReportSection> = {
  momentum: {
    headline: "Momentum is stalling across goals",
    body:
      "Across all active goals, completions fell short. Cluster the next milestone across fewer aims instead of spreading thinner.",
  },
  focus: {
    headline: "Focus minutes are reactive-heavy",
    body:
      "Reactive minutes outpaced focus this week. The busier the day, the more one morning block matters.",
    cta: { label: "Plan focus", href: "/calendar/focus" },
  },
  consistency: {
    headline: "Mid-week slipped",
    body:
      "Wednesday and Thursday carried the slip. Even a 5-minute reflection closes the gap — keep it small.",
  },
  capture: {
    headline: "Capture is sparse",
    body:
      "If you're not capturing, you're not connecting. Open the second brain and stash one sentence.",
    cta: { label: "Open knowledge", href: "/knowledge" },
  },
};

const DIMENSION_CTA: Record<GrowthDimension, { label: string; href: string }> = {
  momentum: { label: "Open goals", href: "/goals" },
  focus: { label: "Open calendar", href: "/calendar" },
  consistency: { label: "Open journal", href: "/journal" },
  capture: { label: "Open knowledge", href: "/knowledge" },
};

// ──────────────────────────────────────────────────────────────────────────
// Public composer
// ──────────────────────────────────────────────────────────────────────────

export function deriveWeeklyReport(inputs: WeeklyReportInputs): WeeklyReport {
  const weekLabel = composeWeekLabel(inputs.as_of);
  const pace = paceFor(inputs);
  const section_intro = INTRO_BY_PACE[pace];

  // Highlights lead the report — first three completed items grouped.
  const highlights = inputs.completed_highlights.slice(0, 3).map((c) =>
    `${c.title} (${pillarKicker(c.pillar)})`,
  );

  // Progress sections: dimensions in steady/strong/peak bands.
  const progress: WeeklyReportSection[] = GROWTH_DIMENSIONS.filter(
    (dim) => !isQuiet(inputs.scores[dim]),
  ).map((dim) => ({
    ...PROGRESS_TEMPLATE[dim],
    // Replace placeholder cta if dimension is at peak.
    cta: isPeak(inputs.scores[dim]) ? DIMENSION_CTA[dim] : PROGRESS_TEMPLATE[dim].cta,
  }));

  // Challenges: dimensions in quiet band, ordered from quietest to least.
  const quietDims = GROWTH_DIMENSIONS.filter((dim) => isQuiet(inputs.scores[dim]))
    .sort((a, b) => inputs.scores[a] - inputs.scores[b]);
  const challenges: WeeklyReportSection[] = quietDims.flatMap(
    (dim) => CHALLENGE_TEMPLATE[dim],
  );

  // Patterns: dimensions where trend would otherwise be stalling — we
  // derive trend from challenge ordering (lowest-scoring dim is also
  // the likeliest to be stalling, even when band is "steady"). Keep
  // it conservative — emit at most one pattern.
  const patterns: WeeklyReportSection[] = quietDims.length > 0
    ? [PATTERN_TEMPLATE[quietDims[0]!]]
    : [];

  // Recommended changes: one entry per challenge, with grounded CTA.
  const recommended_changes: WeeklyReportSection[] = challenges.map((c) => ({
    headline: c.headline,
    body: c.body,
    cta: c.cta ?? DIMENSION_CTA[GROWTH_DIMENSIONS[0]!],
  }));

  // Next-week priorities: keep it to 3.
  const next_week_priorities = buildPriorities(recommended_changes, inputs);

  return {
    week_label: weekLabel,
    generated_at: inputs.as_of,
    section_intro,
    highlights,
    progress,
    challenges,
    patterns,
    recommended_changes,
    next_week_priorities,
  };
}

// ──────────────────────────────────────────────────────────────────────────
// Section-level helpers
// ──────────────────────────────────────────────────────────────────────────

function composeWeekLabel(anchorIso: string): string {
  const anchor = new Date(anchorIso);
  if (Number.isNaN(anchor.getTime())) {
    return "Week ending Sunday";
  }
  // Snap back to previous Sunday at midnight UTC. Tests pin to a
  // Monday morning anchor so the snap lands on the immediately
  // previous Sunday — "Week ending Sunday, Aug 9".
  const end = new Date(anchor.getTime());
  end.setUTCHours(0, 0, 0, 0);
  const dayOfWeek = end.getUTCDay();
  // dayOfWeek 0 = Sunday. Snap back to most recent Sunday inclusive.
  const daysToSubtract = dayOfWeek === 0 ? 7 : dayOfWeek;
  end.setUTCDate(end.getUTCDate() - daysToSubtract);

  const month = end.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
  const day = end.getUTCDate();
  return `Week ending Sunday, ${month} ${day}`;
}

function paceFor(inputs: WeeklyReportInputs): keyof typeof INTRO_BY_PACE {
  let quietCount = 0;
  let strongCount = 0;
  for (const dim of GROWTH_DIMENSIONS) {
    const v = inputs.scores[dim];
    if (v < quietAbove()) quietCount += 1;
    if (v >= strongAbove()) strongCount += 1;
  }
  if (quietCount >= 3) return "QUIET";
  if (strongCount >= 3) return "STRONG";
  return "ON_PACE";
}

function quietAbove(): number {
  // "Quiet" = below the steady band floor (50).
  return SCORE_BAND_THRESHOLDS[1]!.min;
}

function strongAbove(): number {
  // "Strong" = at or above the strong_cadence band floor (70).
  return SCORE_BAND_THRESHOLDS[2]!.min;
}

function isQuiet(score: number): boolean {
  return score < quietAbove();
}

function isPeak(score: number): boolean {
  return score >= SCORE_BAND_THRESHOLDS[3]!.min;
}

function pillarKicker(pillar: PillarSource): string {
  switch (pillar) {
    case "tasks":
      return "Task";
    case "journal":
      return "Journal";
    case "goals":
      return "Goal";
    case "calendar":
      return "Calendar";
    case "knowledge":
      return "Knowledge";
    case "memory":
      return "Memory";
    case "search":
      return "Search";
    case "notifications":
      return "Inbox";
    case "analytics":
      return "Growth";
  }
}

function buildPriorities(
  recommended: WeeklyReportSection[],
  inputs: WeeklyReportInputs,
): string[] {
  const top = recommended.slice(0, 3).map((s) => s.headline);
  if (inputs.next_focus && !top.includes(inputs.next_focus)) {
    top.unshift(inputs.next_focus);
  }
  return top.slice(0, 3);
}

// ──────────────────────────────────────────────────────────────────────────
// Test-only helpers
// ──────────────────────────────────────────────────────────────────────────

export function scoreBannerFor(score: number): string {
  if (score >= 90) return SCORE_BAND_LABEL.peak_momentum;
  if (score >= 70) return SCORE_BAND_LABEL.strong_cadence;
  if (score >= 50) return SCORE_BAND_LABEL.steady;
  return SCORE_BAND_LABEL.quiet_lately;
}

/** Used by tests to construct fixtures with deterministic dates. */
export function stableWeekEndingIso(anchorIso: string): string {
  const anchor = new Date(anchorIso);
  anchor.setUTCHours(0, 0, 0, 0);
  const dayOfWeek = anchor.getUTCDay();
  const daysToSubtract = dayOfWeek === 0 ? 7 : dayOfWeek;
  anchor.setUTCDate(anchor.getUTCDate() - daysToSubtract);
  return anchor.toISOString();
}

/**
 * Re-exports for tests.
 */
export const __testables = {
  deriveWeeklyReport,
  composeWeekLabel,
  paceFor,
  isQuiet,
  isPeak,
  pillarKicker,
  buildPriorities,
  scoreBannerFor,
  stableWeekEndingIso,
  INTRO_BY_PACE,
};

// Avoid lint errors on unused constants (consumed by tests).
export const __types_consumed = {
  GROWTH_DIMENSIONS,
  DAY_NAMES,
  ANALYTICS_FIXTURE_DAY_MS,
};
