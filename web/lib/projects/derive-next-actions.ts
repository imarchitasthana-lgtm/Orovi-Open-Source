/**
 * Orovi — projects / `derive-next-actions.ts`.
 *
 * Pure composer. Picks the top 3 next actions for a project from
 * its `ProjectLite`, `MilestoneProjectStatus`, and pre-computed
 * `project_helpers`. Never imports other derivers.
 *
 * Composition rules (first match wins, then fill from a deterministic
 * set of choice rules so the result is stable for the same input):
 *
 *   1. if status=in_progress + next_up exists + importance>=3 → focused
 *      milestone work
 *   2. if next_up overdue → bring it forward
 *   3. if status=in_progress + health=healthy + recent activity → keep
 *      the rhythm with one micro-task
 *   4. if status=planning + importance>=3 → first deliverable
 *   5. if status=paused → decide-archive-or-resume
 *   6. else → one-line friction reducer
 */

import type {
  ProjectHealth,
  ProjectLite,
  ProjectRecommendation,
  ProjectRecommendations,
} from "./types";

import type { MilestoneProjectStatus } from "./derive-milestone-status";

export interface DeriveNextActionsInputs {
  as_of: string;
  project: ProjectLite;
  milestone_status: MilestoneProjectStatus;
  health: ProjectHealth;
  recent_activity_count_7d: number;
  top_k?: number;
}

const TOP_K_DEFAULT = 3;

export function deriveNextActions(
  inputs: DeriveNextActionsInputs,
): ProjectRecommendations {
  const top_k = inputs.top_k ?? TOP_K_DEFAULT;
  const recommendations: ProjectRecommendation[] = [];
  const seen = new Set<string>();

  const projectPath = `/projects/${inputs.project.id}`;

  function add(rec: ProjectRecommendation) {
    if (seen.has(rec.title)) return;
    seen.add(rec.title);
    recommendations.push(rec);
  }

  const next = inputs.milestone_status.next_up;
  if (next && inputs.project.status === "in_progress") {
    const overdue =
      next.target_date && next.target_date < inputs.as_of;
    add({
      title: next.title,
      rationale: overdue
        ? `Past target by ${days(next.target_date!, inputs.as_of)} day${
            days(next.target_date!, inputs.as_of) === 1 ? "" : "s"
          }.`
        : `Next deliverable on the path — the smallest meaningful output.`,
      href: `${projectPath}?m=${next.id}`,
      estimated_minutes: estimateMinutes(inputs.project.importance, Boolean(overdue)),
      window: overdue ? "today" : "this_week",
    });
  }

  if (inputs.health.band === "at_risk" && next) {
    add({
      title: `Restore momentum on ${next.title}`,
      rationale: "Health band is at risk; bring this deliverable to closure.",
      href: `${projectPath}?m=${next.id}`,
      estimated_minutes: 60,
      window: "today",
    });
  } else if (
    inputs.health.band === "healthy" &&
    inputs.recent_activity_count_7d > 0
  ) {
    add({
      title: "Helm check: one short session",
      rationale: "Healthy band + recent activity = one short session keeps the cadence.",
      href: `${projectPath}?m=${next?.id ?? "next"}`,
      estimated_minutes: 25,
      window: "this_week",
    });
  }

  if (inputs.project.status === "planning" && inputs.project.importance >= 3) {
    add({
      title: "Ship the first small deliverable",
      rationale: "Planning projects stall until one real output lands.",
      href: `${projectPath}?m=new`,
      estimated_minutes: 60,
      window: "this_week",
    });
  }

  if (inputs.project.status === "paused") {
    add({
      title: "Resume or archive",
      rationale: "A paused project that doesn't get resumed becomes a forgotten one.",
      href: `${projectPath}/settings`,
      estimated_minutes: 5,
      window: "today",
    });
  }

  if (recommendations.length === 0) {
    add({
      title: "Capture one sentence",
      rationale: "Even a small reflection is forward motion.",
      href: `/journal/new?project=${inputs.project.id}`,
      estimated_minutes: 5,
      window: "today",
    });
  }

  return {
    project_id: inputs.project.id,
    recommendations: recommendations.slice(0, top_k),
    generated_at: inputs.as_of,
    rationale_short: composeRationaleShort(inputs),
  };
}

function days(targetIso: string, anchorIso: string): number {
  const a = new Date(targetIso).getTime();
  const b = new Date(anchorIso).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.floor((b - a) / (24 * 60 * 60 * 1000));
}

function estimateMinutes(
  importance: ProjectLite["importance"],
  overdue: boolean,
): number {
  // Higher-importance projects deserve deeper blocks.
  const base = overdue ? 90 : importance >= 4 ? 120 : importance >= 3 ? 90 : 60;
  return base;
}

function composeRationaleShort(inputs: DeriveNextActionsInputs): string {
  // Project status always speaks first. A healthy band on a paused,
  // archived, or completed project is the wrong headline. Only after
  // we know the project is active do we report risk or cadence.
  if (inputs.project.status === "archived") return "Archived — review only.";
  if (inputs.project.status === "completed") return "Complete — celebrate and reflect.";
  if (inputs.project.status === "paused") return "Decide: resume or archive.";
  if (inputs.project.status === "planning") return "One deliverable unblocks planning.";
  if (inputs.health.band === "at_risk") return "One milestone closes the gap.";
  if (inputs.health.band === "healthy" && inputs.recent_activity_count_7d > 0) {
    return "Healthy band + recent activity — keep the cadence.";
  }
  return "Top three actions ranked by leverage.";
}

/** Test-only export. */
export const __testables = {
  deriveNextActions,
  days,
  estimateMinutes,
  composeRationaleShort,
};
