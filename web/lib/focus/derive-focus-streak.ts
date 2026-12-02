import type {
  CompletedSession,
  FocusSessionInputs,
  FocusStreak,
  StreakPattern,
} from "./types";

import {
  MORNING_BAND_END_HOUR,
  MORNING_BAND_START_HOUR,
  RECENT_7D_DAYS,
  RECENT_WINDOW_DAYS,
} from "./constants";

/**
 * Orovi — Focus streak (non-addictive).
 *
 * Pure. Returns the *single* shape that surfaces in the home card.
 * Always density/peak/rhythm — never a 🔥 day count.
 *
 * Math anchors (matched by tests):
 *   - RECENT_WINDOW_DAYS = 14 (density window)
 *   - RECENT_7D_DAYS = 7 (rhythm window — mornings last week)
 *   - MORNING_BAND_START_HOUR / MORNING_BAND_END_HOUR = 06:00 / 11:00 UTC
 *   - density_pct = unique session-days / RECENT_WINDOW_DAYS × 100
 *   - peak_minutes = max(actual_duration_minutes) this month
 *   - rhythm_mornings_last_7d = sessions starting in morning band last 7d
 *
 * **Timezone convention:** UTC throughout, matching `best-time-chart.tsx`.
 * Tests run deterministically regardless of CI machine timezone.
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const completedOnly = (
  s: FocusSessionInputs["recentSessions"][number],
): s is CompletedSession => s.state === "completed";

const isMorningUtc = (iso: string): boolean => {
  const d = new Date(iso);
  const h = d.getUTCHours();
  return h >= MORNING_BAND_START_HOUR && h < MORNING_BAND_END_HOUR;
};

const computeDensityPct = (
  sessions: CompletedSession[],
  nowMs: number,
): number => {
  const days = new Set<string>();
  for (const s of sessions) {
    const d = new Date(s.ended_running_at);
    if (Number.isNaN(d.getTime())) continue;
    if (nowMs - d.getTime() > RECENT_WINDOW_DAYS * MS_PER_DAY) continue;
    d.setUTCHours(0, 0, 0, 0);
    days.add(d.toISOString().slice(0, 10));
  }
  return Math.round((days.size / RECENT_WINDOW_DAYS) * 100);
};

const computePeakMinutes = (
  sessions: CompletedSession[],
  nowMs: number,
): number => {
  const monthAgo = nowMs - 30 * MS_PER_DAY;
  return sessions.reduce((peak, s) => {
    const t = Date.parse(s.ended_running_at);
    if (Number.isNaN(t) || t < monthAgo) return peak;
    return s.actual_duration_minutes > peak ? s.actual_duration_minutes : peak;
  }, 0);
};

const computeRhythmMornings = (
  sessions: CompletedSession[],
  nowMs: number,
): number => {
  const since = nowMs - RECENT_7D_DAYS * MS_PER_DAY;
  return sessions.filter(
    (s) =>
      Date.parse(s.started_running_at) >= since &&
      isMorningUtc(s.started_running_at),
  ).length;
};

const pickPattern = (
  densityPct: number,
  peakMinutes: number,
  rhythm: number,
): StreakPattern => {
  if (rhythm >= RECENT_7D_DAYS - 1) return "rhythm";
  if (peakMinutes >= 90) return "peak";
  return "density";
};

const composeSummary = (
  pattern: StreakPattern,
  densityPct: number,
  peakMinutes: number,
  rhythm: number,
): string => {
  switch (pattern) {
    case "rhythm":
      return `${rhythm} of the last ${RECENT_7D_DAYS} days started with a morning focus session.`;
    case "peak":
      return `Your longest session this month was ${peakMinutes} min.`;
    case "density":
    default:
      return `${densityPct}% of the last ${RECENT_WINDOW_DAYS} days included a focus session.`;
  }
};

export function deriveFocusStreak(
  inputs: FocusSessionInputs,
  now: Date,
): FocusStreak {
  const completed = inputs.recentSessions.filter(completedOnly);
  const nowMs = now.getTime();

  const densityPct = computeDensityPct(completed, nowMs);
  const peakMinutes = computePeakMinutes(completed, nowMs);
  const rhythm = computeRhythmMornings(completed, nowMs);
  const pattern = pickPattern(densityPct, peakMinutes, rhythm);

  return {
    pattern,
    density_pct: densityPct,
    peak_minutes: peakMinutes,
    rhythm_mornings_last_7d: rhythm,
    summary: composeSummary(pattern, densityPct, peakMinutes, rhythm),
  };
}

export const __testables = {
  deriveFocusStreak,
  RECENT_WINDOW_DAYS,
  RECENT_7D_DAYS,
  MORNING_BAND_START_HOUR,
  MORNING_BAND_END_HOUR,
};
