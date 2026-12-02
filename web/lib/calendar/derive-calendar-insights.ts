import type { CalendarEvent } from "@/lib/api/calendar";
import type {
  CalendarInsight,
  CalendarInsightCategory,
  CalendarInsightSeverity,
  DeadlineLoadView,
  TimeAllocation,
} from "./types";

/**
 * Orovi — calendar coach insights.
 *
 * Mirrors `lib/journal/derive-insights.ts` so the cross-pillar
 * coach composite (when it ships) can consume both shapes
 * identically. Five calibrated categories:
 *
 *   overloaded  — ≥1 day over capacity
 *   reactive    — reactive ≥ 50% of total minutes
 *   focus       — focus ≥ 25% of total minutes
 *   allocation  — total < 4h (light week)
 *   pattern     — busiest-day copy
 *
 * Filtering rules are deterministic; ordering is advisory → info.
 */

const SEVERITY_ORDER: Record<CalendarInsightSeverity, number> = {
  advisory: 0,
  info: 1,
};

const SIGNALS = {
  REACTIVE_HEAVY_PCT: 50,
  FOCUS_HEALTHY_PCT: 25,
  LIGHT_WEEK_MINUTES: 4 * 60,
} as const;

export function deriveCalendarInsights(
  events: CalendarEvent[],
  allocation: TimeAllocation,
  load: DeadlineLoadView,
  now: Date,
): CalendarInsight[] {
  const insights: CalendarInsight[] = [];

  if (load.total_overloaded_days >= 1) {
    const dayList = load.days
      .filter((d) => d.is_overloaded)
      .slice(0, 3)
      .map((d) => d.date)
      .join(", ");
    insights.push({
      severity: "advisory",
      category: "overloaded",
      headline: `${load.total_overloaded_days} day${load.total_overloaded_days === 1 ? "" : "s"} look overloaded`,
      body: `Reactive time is exceeding capacity on ${dayList}. Consider moving at least one meeting or appointment to a quieter day.`,
      cta: "Review conflicts",
      ctaHref: "/calendar/focus",
    });
  }

  if (
    allocation.total_minutes > 0 &&
    allocation.reactive_pct >= SIGNALS.REACTIVE_HEAVY_PCT
  ) {
    insights.push({
      severity: "advisory",
      category: "reactive",
      headline: "This week is mostly reactive",
      body: `${allocation.reactive_pct}% of your scheduled hours are meetings + appointments. Protect at least one focus block.`,
      cta: "Block focus time",
      ctaHref: "/calendar/focus",
    });
  }

  if (allocation.focus_pct >= SIGNALS.FOCUS_HEALTHY_PCT) {
    insights.push({
      severity: "info",
      category: "focus",
      headline: "Your focus share is healthy",
      body: `${allocation.focus_pct}% of the week is blocked for deep work. Keep that ratio — it's the part that moves goals forward.`,
    });
  }

  if (
    allocation.total_minutes > 0 &&
    allocation.total_minutes < SIGNALS.LIGHT_WEEK_MINUTES
  ) {
    insights.push({
      severity: "info",
      category: "allocation",
      headline: "Light schedule this week",
      body: "You have breathing room. Pick one goal and book a 90-minute focus block — momentum comes from a single intentional session.",
    });
  }

  const reactiveHeavyDays = load.days.filter((d) => d.is_reactive_heavy).length;
  if (reactiveHeavyDays >= 3) {
    insights.push({
      severity: "advisory",
      category: "pattern",
      headline: `${reactiveHeavyDays} of 7 days lean reactive`,
      body: "When reactive minutes out-pace focus, the week feels full but nothing moves forward. Pick the lightest day and protect it.",
    });
  }

  // Pattern: busiest day. (Deterministic — only emit if there is a
  // real busy day with > 4h scheduled.)
  if (load.busiest_day && load.busiest_day.minutes >= 4 * 60) {
    insights.push({
      severity: "info",
      category: "pattern",
      headline: `${load.busiest_day.date} is your busiest day`,
      body: `${load.busiest_day.minutes} minutes scheduled. Treat it as such — defend your morning on that day.`,
    });
  }

  // Suppress if we somehow generated nothing.
  if (insights.length === 0 && events.length > 0) {
    insights.push({
      severity: "info",
      category: "pattern",
      headline: "A steady week",
      body: "Nothing screams for attention. Steady weeks are where the real progress compounds.",
    });
  }

  // Sort advisory → info preserving source order within band.
  return insights.sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity],
  );
}

export const __testables = {
  deriveCalendarInsights,
  SEVERITY_ORDER,
  SIGNALS,
};

export type { CalendarInsightCategory };
