import type { Goal } from "./types";
import { deriveHealth } from "./derive-health";
import { deriveDeadlineRisk } from "./derive-deadline-risk";
import { deriveMomentum } from "./derive-momentum";
import { deriveMilestoneProgress, daysToNextUp } from "./milestone-progress";

/**
 * Orovi — goal coaching insights.
 *
 * `deriveInsights()` returns the AI coaching cues the dashboard
 * and goal workspace surface. Each insight carries:
 *
 *   - `severity` — "info" | "advisory" | "urgent"
 *   - `category` — taxonomic slot the UI uses to colour-code
 *   - `headline` — short title
 *   - `body` — single sentence the user reads
 *   - `cta` — optional one-tap action label
 *   - `ctaHref` — optional href the dashboard honours
 *
 * Insertion order is intentional — the most actionable insight
 * goes first so the user reads the highest-leverage cue before
 * scrolling.
 *
 * Pure, deterministic, tested directly.
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export type GoalInsightSeverity = "info" | "advisory" | "urgent";
export type GoalInsightCategory =
  | "deadline"
  | "momentum"
  | "milestone"
  | "habit"
  | "celebration"
  | "scope";

export interface GoalInsight {
  severity: GoalInsightSeverity;
  category: GoalInsightCategory;
  headline: string;
  body: string;
  cta?: string;
  ctaHref?: string;
}

function daysAgo(now: Date, iso: string | null | undefined): number | null {
  if (!iso) return null;
  const stamp = new Date(iso).getTime();
  if (Number.isNaN(stamp)) return null;
  return Math.floor((now.getTime() - stamp) / MS_PER_DAY);
}

/**
 * Build the ordered list of insights. When the goal is already
 * complete, returns the celebration pack.
 */
export function deriveInsights(goal: Goal, now: Date): GoalInsight[] {
  if (goal.status === "completed") {
    return [
      {
        severity: "info",
        category: "celebration",
        headline: "Goal complete",
        body: `You finished "${goal.title}". Capture a note about what worked — it teaches future you.`,
        cta: "Reflect",
        ctaHref: `/journal/new?goal=${goal.id}`,
      },
    ];
  }

  const health = deriveHealth(goal, now);
  const deadline = deriveDeadlineRisk(goal, now);
  const momentum = deriveMomentum(goal, now, 4);
  const milestones = deriveMilestoneProgress(goal, now);
  const idleSince = daysAgo(now, goal.updated_at) ?? 0;

  const insights: GoalInsight[] = [];

  // Celebratory push for the most recent milestone close.
  const mostRecent = goal.milestones
    .filter((m) => m.completed_at)
    .sort((a, b) =>
      new Date(b.completed_at as string).getTime() -
      new Date(a.completed_at as string).getTime(),
    )[0];
  if (mostRecent?.completed_at) {
    const days = daysAgo(now, mostRecent.completed_at);
    if (days !== null && days <= 3) {
      insights.push({
        severity: "info",
        category: "celebration",
        headline: "Recent milestone",
        body: `"${mostRecent.title}" shipped ${days === 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`}. Nice.`,
      });
    }
  }

  // Deadline urgent.
  if (deadline.band === "off_track" && deadline.daysRemaining !== null) {
    insights.push({
      severity: "urgent",
      category: "deadline",
      headline: "Deadline at risk",
      body:
        deadline.daysRemaining >= 0
          ? `${deadline.daysRemaining} days left and the gap is widening. Consider scoping down one milestone.`
          : `The goal is past its target date. Revisit scope or push the deadline intentionally.`,
      cta: "Reshape plan",
      ctaHref: `/goals/${goal.id}/edit?field=plan`,
    });
  } else if (deadline.band === "at_risk") {
    insights.push({
      severity: "advisory",
      category: "deadline",
      headline: "Tight but possible",
      body: `You're behind ideal pace by ${Math.max(1, Math.round((deadline.requiredPerDay ?? 0) - (deadline.actualPerDay ?? 0)))} pts/day. A focused afternoon closes the gap.`,
      cta: "Open next milestone",
      ctaHref: milestones.nextUp ? `/goals/${goal.id}#milestone-${milestones.nextUp.id}` : undefined,
    });
  }

  // Idle nudge.
  if (idleSince >= 10) {
    insights.push({
      severity: "advisory",
      category: "momentum",
      headline: "Quiet for a while",
      body: `${idleSince} days since the last touch. A 10-minute review rebuilds the rhythm.`,
      cta: "Quick review",
      ctaHref: `/goals/${goal.id}`,
    });
  }

  // Stalling momentum.
  if (momentum.trend === "stalling") {
    insights.push({
      severity: "advisory",
      category: "momentum",
      headline: "Momentum is stalling",
      body: `Recent weeks have fewer completions. Pick the next milestone and put it on today's calendar.`,
      cta: milestones.nextUp ? "Work on next" : "Open plan",
      ctaHref: milestones.nextUp ? `/goals/${goal.id}#milestone-${milestones.nextUp.id}` : `/goals/${goal.id}/edit`,
    });
  }

  // Habit coupling reminder.
  if (goal.related_habit_ids.length === 0 && milestones.weightedPercent < 70 && idleSince < 10) {
    insights.push({
      severity: "info",
      category: "habit",
      headline: "Anchor with a habit",
      body: `Coupling "${goal.title}" to a daily habit lifts completion rates noticeably.`,
    });
  }

  // Scope reminder when no progress in a fresh window.
  if (momentum.completions === 0 && idleSince >= 5 && goal.milestones.length > 3) {
    insights.push({
      severity: "advisory",
      category: "scope",
      headline: "Maybe too many milestones",
      body: `Three or fewer focused milestones moves faster than a long roadmap. Consider collapsing the lower-impact ones.`,
      cta: "Tighten scope",
      ctaHref: `/goals/${goal.id}/edit?field=milestones`,
    });
  }

  // Fall-back encouragement when health is steady but no other insights fired.
  if (insights.length === 0 && health.band === "steady") {
    const days = daysToNextUp(goal, now);
    insights.push({
      severity: "info",
      category: "milestone",
      headline: days !== null && days <= 7 ? "Next milestone is close" : "Keep the rhythm",
      body:
        days !== null && days <= 7
          ? `Next milestone lands in ${days === 0 ? "hours" : `${days} day${days === 1 ? "" : "s"}`}. A short session today closes the loop.`
          : `Steady progress. The next milestone is your best ROI today.`,
    });
  }

  // Sort: urgent → advisory → info, preserving original within band.
  const order: Record<GoalInsightSeverity, number> = { urgent: 0, advisory: 1, info: 2 };
  insights.sort((a, b) => order[a.severity] - order[b.severity]);
  return insights;
}

/** Exposed only for tests. */
export const __testables = { deriveInsights };

// A sentinel compiler hint to remind callers this is the API
// surface — remove if the module grows exported helpers elsewhere.
export const GOAL_INSIGHTS_API_VERSION = 1 as const;
