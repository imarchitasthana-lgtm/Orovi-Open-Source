/**
 * Orovi — projects / `derive-project-insights.ts`.
 *
 * Pure composer. Builds the ordered insight strip for a project
 * workspace from typed inputs:
 *   - ProjectHealth (computed by caller)
 *   - MilestoneProjectStatus (computed by caller)
 *   - recent activity counts (computed by caller)
 *
 * No cross-pillar imports. Closed-set shape is preserved for the
 * notification + analytics layers' meta-learnings.
 */

import {
  PROJECT_INSIGHT_DIMENSIONS,
  PROJECT_SEVERITY_ORDER,
  type ProjectHealth,
  type ProjectInsight,
  type ProjectInsightDimension,
  type ProjectSeverity,
  type ProjectStatus,
} from "./types";

import type { MilestoneProjectStatus } from "./derive-milestone-status";

const DIMENSION_ORDER: Record<ProjectInsightDimension, number> = {
  blocker: 0,
  momentum: 1,
  progress: 2,
  suggestion: 3,
  celebration: 4,
};

const MAX_INSIGHTS_DEFAULT = 6;

export interface DeriveProjectInsightsInputs {
  as_of: string;
  project_id: string;
  status: ProjectStatus;
  importance: 1 | 2 | 3 | 4 | 5;
  health: ProjectHealth;
  milestone_status: MilestoneProjectStatus;
  recent_activity_count_7d: number;
  /** Optional completed-7d count for celebration cues. */
  completed_milestones_7d: string[] | null;
  max?: number;
}

export function deriveProjectInsights(
  inputs: DeriveProjectInsightsInputs,
): ProjectInsight[] {
  const max = inputs.max ?? MAX_INSIGHTS_DEFAULT;
  const out: ProjectInsight[] = [];
  const dedupe = new Set<string>();

  function push(insight: ProjectInsight) {
    const key = `${insight.id}::${insight.title}`;
    if (dedupe.has(key)) return;
    dedupe.add(key);
    out.push(insight);
  }

  // 1. Blocker — overdue incomplete milestone.
  const next = inputs.milestone_status.next_up;
  if (next && next.target_date) {
    const days = daysFromTarget(next.target_date, inputs.as_of);
    if (days < 0) {
      push({
        id: `insight-blocker-overdue-${next.id}-${inputs.as_of}`,
        dimension: "blocker",
        severity: "urgent",
        title: `Overdue: ${next.title}`,
        body: `This milestone is ${Math.abs(days)} day${
          Math.abs(days) === 1 ? "" : "s"
        } past its target. Either ship or push the date intentionally.`,
        reason:
          `Milestone target_date is ${next.target_date}; ${Math.abs(days)} days in the past.`,
        cta: { label: "Open milestone", href: `/projects/${inputs.project_id}?m=${next.id}` },
      });
    } else if (days <= 7 && next.status !== "completed") {
      push({
        id: `insight-blocker-due-soon-${next.id}-${inputs.as_of}`,
        dimension: "blocker",
        severity: "advisory",
        title: `Due this week: ${next.title}`,
        body: `A 60–90 minute focus block closes the loop.`,
        reason: `Milestone target_date within 7 days; status=${next.status}.`,
        cta: { label: "Block focus", href: `/calendar/focus?project=${inputs.project_id}` },
      });
    }
  }

  // 2. Momentum — stalling or quiet.
  if (inputs.health.band === "at_risk") {
    push({
      id: `insight-momentum-atrisk-${inputs.project_id}-${inputs.as_of}`,
      dimension: "momentum",
      severity: "urgent",
      title: "The project is at risk",
      body:
        "Either momentum has stalled or the deadline is in jeopardy. Pick one small milestone today.",
      reason:
        `health.band=at_risk; drivers → ${inputs.health.drivers.slice(0, 2).join("; ")}.`,
      cta: { label: "Open project", href: `/projects/${inputs.project_id}` },
    });
  } else if (inputs.recent_activity_count_7d === 0 && inputs.status !== "completed") {
    push({
      id: `insight-momentum-quiet-${inputs.project_id}-${inputs.as_of}`,
      dimension: "momentum",
      severity: "advisory",
      title: "A quiet week",
      body: "Even one note this week keeps the project alive. Pick the smallest conceivable move.",
      reason: `recent_activity_count_7d = 0.`,
    });
  }

  // 3. Progress — celebration if a milestone just landed.
  if ((inputs.completed_milestones_7d?.length ?? 0) > 0) {
    const last = inputs.completed_milestones_7d![0]!;
    push({
      id: `insight-celebration-last-${inputs.project_id}-${inputs.as_of}`,
      dimension: "celebration",
      severity: "info",
      title: `${last} shipped`,
      body: "That's the rhythm. One sentence about what worked goes a long way.",
      reason: "Most recent milestone completion inside the window.",
    });
  }

  // 4. Progress — all complete.
  if (inputs.milestone_status.status_rollup === "all_complete") {
    push({
      id: `insight-progress-done-${inputs.project_id}-${inputs.as_of}`,
      dimension: "progress",
      severity: "info",
      title: "All milestones complete",
      body: "Mark the project complete, archive it, and let the lessons compound.",
      reason: "All milestones reached the 'completed' status.",
      cta: { label: "Mark complete", href: `/projects/${inputs.project_id}/settings` },
    });
  }

  // 5. Suggestion — first high-importance plan.
  if (inputs.status === "planning" && inputs.importance >= 4) {
    push({
      id: `insight-suggestion-planning-${inputs.project_id}-${inputs.as_of}`,
      dimension: "suggestion",
      severity: "advisory",
      title: "One milestone gets you out of planning",
      body: "Pick the smallest meaningful output and ship it. Planning tends to ship more plans; ship one thing.",
      reason: `status=planning AND importance >= 4.`,
      cta: { label: "Open templates", href: `/projects/templates` },
    });
  }

  // 6. Health-band softening — quietly healthy.
  if (inputs.health.band === "healthy" && inputs.recent_activity_count_7d > 0) {
    push({
      id: `insight-progress-healthy-${inputs.project_id}-${inputs.as_of}`,
      dimension: "progress",
      severity: "info",
      title: "Healthy rhythm this week",
      body: "Keep the cadence. The compounding is invisible until it isn't.",
      reason: "health.band=healthy AND activity inside the window.",
    });
  }

  // Self-kicker — never empty.
  if (out.length === 0) {
    push({
      id: `insight-self-quiet-${inputs.project_id}-${inputs.as_of}`,
      dimension: "suggestion",
      severity: "info",
      title: "Project is moving on its own schedule",
      body: "Nothing this week asks for attention — that's a feature.",
      reason: "No insight rule fired; self-source fallback to keep the strip honest.",
    });
  }

  // Sort by severity → dimension → id (stable).
  out.sort((a, b) => {
    const sev = PROJECT_SEVERITY_ORDER[a.severity] - PROJECT_SEVERITY_ORDER[b.severity];
    if (sev !== 0) return sev;
    const dim = DIMENSION_ORDER[a.dimension] - DIMENSION_ORDER[b.dimension];
    if (dim !== 0) return dim;
    return a.id.localeCompare(b.id);
  });

  return out.length <= max ? out : out.slice(0, max);
}

function daysFromTarget(iso: string, anchorIso: string): number {
  const stamp = new Date(iso).getTime();
  if (Number.isNaN(stamp)) return Number.POSITIVE_INFINITY;
  const anchor = new Date(anchorIso).getTime();
  return Math.floor((stamp - anchor) / (24 * 60 * 60 * 1000));
}

/** Test-only export. */
export const __testables = {
  deriveProjectInsights,
  DIMENSION_ORDER,
  MAX_INSIGHTS_DEFAULT,
};

// Reach-through to keep the closed-set surface discoverable.
export const __PROJECT_INSIGHT_DIMENSIONS: readonly ProjectInsightDimension[] =
  PROJECT_INSIGHT_DIMENSIONS;

// PROJECT_SEVERITY_ORDER is re-exported as-is from ./types above; the
// `ProjectSeverity` closed-set already drives ordering.
