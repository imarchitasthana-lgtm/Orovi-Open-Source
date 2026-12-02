import {
  LONG_DURATION_MIN,
  MORNING_BAND_END_HOUR,
  MORNING_BAND_START_HOUR,
  SHORT_DURATION_MIN,
  RECENT_WINDOW_DAYS,
} from "./constants";
import type {
  CompletedSession,
  FocusInsight,
  FocusInsightCategory,
  FocusSessionInputs,
} from "./types";

const MS_PER_HOUR = 60 * 60 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;

/**
 * Orovi — Focus insights.
 *
 * Pure. Generates a deterministic list of up to 6 `FocusInsight`s
 * across the closed-set categories. The category order is preserved
 * within a severity band so the dashboard reads top-down:
 *
 *   best_time → longest_session → mode_effectiveness →
 *   streak_improvement → interruption_source → recovery_pattern
 */
const completedOnly = (
  s: FocusSessionInputs["recentSessions"][number],
): s is CompletedSession => s.state === "completed";

function buildBestTimeInsight(
  sessions: CompletedSession[],
): FocusInsight | null {
  const candidates = sessions.filter(
    (s) => s.reflection.quality !== "scattered",
  );
  if (candidates.length < 3) return null;

  const buckets = { morning: 0, midday: 0, afternoon: 0, evening: 0 };
  const totals = { morning: 0, midday: 0, afternoon: 0, evening: 0 };

  for (const s of candidates) {
    const start = new Date(s.started_running_at);
    const hour = start.getHours();
    const bucket: keyof typeof buckets =
      hour < MORNING_BAND_END_HOUR && hour >= MORNING_BAND_START_HOUR
        ? "morning"
        : hour < 14
          ? "midday"
          : hour < 18
            ? "afternoon"
            : "evening";
    buckets[bucket] += 1;
    totals[bucket] += s.elapsed_active_minutes;
  }

  let bestBucket: keyof typeof buckets | null = null;
  let bestAvg = 0;
  for (const bucket of Object.keys(buckets) as (keyof typeof buckets)[]) {
    if (buckets[bucket] === 0) continue;
    const avg = totals[bucket] / buckets[bucket];
    if (avg > bestAvg) {
      bestAvg = avg;
      bestBucket = bucket;
    }
  }
  if (!bestBucket) return null;

  return {
    severity: "info",
    category: "best_time",
    headline: `Your sharpest window is ${bestBucket}.`,
    body: `${buckets[bestBucket]} of your last ${candidates.length} quality sessions started in the ${bestBucket} and averaged ${Math.round(bestAvg)} minutes of active time.`,
    cta: "See sessions",
    ctaHref: `/focus/history?window=${bestBucket}`,
  };
}

function buildLongestSessionInsight(
  sessions: CompletedSession[],
  now: Date,
): FocusInsight | null {
  const monthAgo = now.getTime() - 30 * MS_PER_DAY;
  const recent = sessions.filter(
    (s) => Date.parse(s.ended_running_at) >= monthAgo,
  );
  if (recent.length === 0) return null;
  const peak = recent.reduce((best, s) =>
    s.actual_duration_minutes > best.actual_duration_minutes ? s : best,
  );

  return {
    severity: "info",
    category: "longest_session",
    headline: `Your longest session this month was ${peak.actual_duration_minutes} min.`,
    body: `Started ${new Date(peak.started_running_at).toLocaleDateString([], {
      weekday: "long",
      month: "short",
      day: "numeric",
    })} — distractions captured: ${peak.distractions.length}.`,
  };
}

function buildModeEffectivenessInsight(
  sessions: CompletedSession[],
): FocusInsight | null {
  if (sessions.length < 3) return null;
  const totals: Record<string, { count: number; avg: number; qualityHits: number }> = {};
  for (const s of sessions) {
    const mod = s.plan.mode;
    if (!totals[mod]) totals[mod] = { count: 0, avg: 0, qualityHits: 0 };
    totals[mod].count += 1;
    totals[mod].avg += s.elapsed_active_minutes;
    if (s.reflection.quality === "flow" || s.reflection.quality === "productive") {
      totals[mod].qualityHits += 1;
    }
  }
  let bestMode: string | null = null;
  let bestScore = 0;
  for (const [mode, stats] of Object.entries(totals)) {
    if (stats.count === 0) continue;
    const score = (stats.qualityHits / stats.count) * 100 + stats.avg / stats.count;
    if (score > bestScore) {
      bestScore = score;
      bestMode = mode;
    }
  }
  if (!bestMode) return null;
  const t = totals[bestMode];
  if (!t) return null;
  return {
    severity: "advisory",
    category: "mode_effectiveness",
    headline: `${bestMode.replace("_", " ")} is your most reliable mode.`,
    body: `${Math.round((t.qualityHits / t.count) * 100)}% of ${bestMode} sessions ended productive or in flow, averaging ${Math.round(t.avg / t.count)} active minutes.`,
    cta: "Compare modes",
    ctaHref: `/focus/insights?mode=${bestMode}`,
  };
}

function buildStreakImprovementInsight(
  sessions: CompletedSession[],
  now: Date,
): FocusInsight | null {
  const daysWithSession = new Set<string>();
  for (const s of sessions) {
    const d = new Date(s.ended_running_at);
    if (Number.isNaN(d.getTime())) continue;
    if (now.getTime() - d.getTime() > RECENT_WINDOW_DAYS * MS_PER_DAY) continue;
    d.setUTCHours(0, 0, 0, 0);
    daysWithSession.add(d.toISOString().slice(0, 10));
  }
  if (daysWithSession.size < 5) return null;
  const densityPct = Math.round(
    (daysWithSession.size / RECENT_WINDOW_DAYS) * 100,
  );
  if (densityPct < 60) return null;
  return {
    severity: "info",
    category: "streak_improvement",
    headline: `${daysWithSession.size} of the last ${RECENT_WINDOW_DAYS} days included a focus session.`,
    body: `Your density is ${densityPct}% — keep sessions short and intentional rather than chasing a streak number.`,
  };
}

function buildInterruptionSourceInsight(
  sessions: CompletedSession[],
): FocusInsight | null {
  if (sessions.length === 0) return null;
  const promoted: { count: number; firstText: string | null } = {
    count: 0,
    firstText: null,
  };
  const dismissed = { count: 0 };
  for (const s of sessions) {
    for (const d of s.distractions) {
      if (d.status === "promoted") {
        promoted.count += 1;
        if (!promoted.firstText) promoted.firstText = d.text;
      } else if (d.status === "dismissed") {
        dismissed.count += 1;
      }
    }
  }
  if (promoted.count === 0 && dismissed.count === 0) return null;
  return {
    severity: "info",
    category: "interruption_source",
    headline: `You captured ${promoted.count} promotions and ${dismissed.count} dismisses.`,
    body: promoted.firstText
      ? `Most recent promotion: "${promoted.firstText}". Future sessions may want to surface this kind of pattern earlier.`
      : "No promoted distractions yet. The capture sheet is ready when you need it.",
    cta: "View captures",
    ctaHref: "/focus/history?show=distractions",
  };
}

function buildRecoveryPatternInsight(
  sessions: CompletedSession[],
): FocusInsight | null {
  if (sessions.length < 4) return null;
  const tooShort = sessions.filter(
    (s) => s.actual_duration_minutes < SHORT_DURATION_MIN,
  ).length;
  const shareShort = tooShort / sessions.length;
  if (shareShort >= 0.25) {
    return {
      severity: "advisory",
      category: "recovery_pattern",
      headline: `${Math.round(shareShort * 100)}% of recent sessions ended before ${SHORT_DURATION_MIN} min.`,
      body: "Try a single 45-min block tomorrow to reset the rhythm. Short sessions can be restful, but a stretch protects momentum.",
      cta: "Plan 45 min",
      ctaHref: "/focus/start?duration=45",
    };
  }
  const longAndGood = sessions.filter(
    (s) =>
      s.actual_duration_minutes >= LONG_DURATION_MIN &&
      (s.reflection.quality === "flow" ||
        s.reflection.quality === "productive"),
  ).length;
  const shareLongGood = longAndGood / sessions.length;
  if (shareLongGood >= 0.5) {
    return {
      severity: "info",
      category: "recovery_pattern",
      headline: "Long sessions are landing well.",
      body: `${Math.round(shareLongGood * 100)}% of recent blocks ran ${LONG_DURATION_MIN}+ min and ended productive or in flow — protect the rhythm.`,
    };
  }
  return null;
}

const CATEGORY_ORDER: FocusInsightCategory[] = [
  "best_time",
  "longest_session",
  "mode_effectiveness",
  "streak_improvement",
  "interruption_source",
  "recovery_pattern",
];

const SEVERITY_ORDER: Record<FocusInsight["severity"], number> = {
  urgent: 0,
  advisory: 1,
  info: 2,
};

/**
 * Build the deduped, severity-sorted list of focus insights. Pure.
 * Always capped at 6 (one per category) so the dashboard never
 * presents a wall.
 */
export function deriveFocusInsights(
  inputs: FocusSessionInputs,
  now: Date,
): FocusInsight[] {
  const completed = inputs.recentSessions.filter(completedOnly);
  const candidates: (FocusInsight | null)[] = [
    buildBestTimeInsight(completed),
    buildLongestSessionInsight(completed, now),
    buildModeEffectivenessInsight(completed),
    buildStreakImprovementInsight(completed, now),
    buildInterruptionSourceInsight(completed),
    buildRecoveryPatternInsight(completed),
  ];
  const existing = candidates.filter((i): i is FocusInsight => i !== null);
  // Insertion order follows canonical CATEGORY_ORDER (best_time first).
  const ordered = [...existing].sort(
    (a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category),
  );
  // Stability: ties inside a band keep the category order above.
  return ordered.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
}

export const __testables = {
  deriveFocusInsights,
  SHORT_DURATION_MIN,
  LONG_DURATION_MIN,
  MORNING_BAND_START_HOUR,
  MORNING_BAND_END_HOUR,
  RECENT_WINDOW_DAYS,
};
