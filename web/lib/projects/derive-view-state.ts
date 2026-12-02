/**
 * Orovi — projects / `derive-view-state.ts`.
 *
 * Pure composer — picks the recommended primary view + a fallback
 * for a project based on its shape (milestone count, task count,
 * user override).
 *
 * Rule cascade (first match wins):
 *   1. user_override → use override as primary, fallback is list
 *   2. status=paused → list (calm), fallback kanban
 *   3. milestone_count ≥ 3 || has_linked_goals → roadmap,
 *      fallback kanban
 *   4. task_count_milestones ≥ 3 (per milestone) → kanban,
 *      fallback list
 *   5. default → list, fallback roadmap
 */

import type { ProjectLite, ProjectView, ProjectViewState } from "./types";

export interface DeriveProjectViewStateInputs {
  project: ProjectLite;
  /** Total project milestones. */
  milestone_count: number;
  /** Average tasks per milestone (caller-computed). */
  avg_tasks_per_milestone: number;
  /** Linked goal ids (pre-computed by caller). */
  linked_goal_ids: string[];
  /** Optional user override from preferences. */
  user_override?: ProjectView | null;
}

export function deriveProjectViewState(
  inputs: DeriveProjectViewStateInputs,
): ProjectViewState {
  const override = inputs.user_override ?? null;

  if (override) {
    return {
      project_id: inputs.project.id,
      primary: override,
      fallback: fallbackFor(override),
      rationale: "Preference set in projects controls.",
    };
  }

  if (inputs.project.status === "paused") {
    return {
      project_id: inputs.project.id,
      primary: "list",
      fallback: "kanban",
      rationale: "Calm view for paused projects — scroll once, pick up when ready.",
    };
  }

  if (inputs.milestone_count >= 3 || inputs.linked_goal_ids.length >= 1) {
    return {
      project_id: inputs.project.id,
      primary: "roadmap",
      fallback: "kanban",
      rationale:
        "Three-plus deliverables (or a linked goal) read cleanly as a roadmap.",
    };
  }

  if (inputs.avg_tasks_per_milestone >= 2) {
    return {
      project_id: inputs.project.id,
      primary: "kanban",
      fallback: "list",
      rationale: "Each milestone has 2+ tasks — kanban surfaces the in-progress column.",
    };
  }

  return {
    project_id: inputs.project.id,
    primary: "list",
    fallback: "roadmap",
    rationale: "Light project — list keeps the visuals quiet.",
  };
}

function fallbackFor(view: ProjectView): ProjectView {
  switch (view) {
    case "list":
      return "roadmap";
    case "kanban":
      return "list";
    case "roadmap":
      return "kanban";
    case "timeline":
      return "list";
    case "calendar":
      return "roadmap";
    case "mind_map":
      return "list";
  }
}

/** Test-only export. */
export const __testables = {
  deriveProjectViewState,
  fallbackFor,
};
