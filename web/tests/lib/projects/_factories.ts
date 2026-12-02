/**
 * Projects test factories.
 * Deterministic builders for the 8 projects/pillar derivers.
 * Mirrors `tests/lib/analytics/_factories.ts`.
 */

import {
  deriveProjectHealth,
  deriveProjectInsights,
  deriveProjectSummaries,
  deriveNextActions,
  deriveAppliedTemplate,
  deriveProjectEmptyState,
  deriveProjectViewState,
  PROJECTS_FIXTURE_NOW,
  SAMPLE_PROJECTS,
  type Project,
  type ProjectHealth,
  type DeriveProjectInsightsInputs as ProjectInsightsInputs,
  type ProjectLite,
  type ProjectMilestoneLite,
  type ProjectRecommendations,
  type ProjectSummary,
} from "@/lib/projects";

export function makeProjectLite(overrides?: Partial<ProjectLite>): ProjectLite {
  return {
    id: "proj-test",
    owner_id: "user-test",
    title: "Test project",
    description: null,
    motivation: null,
    status: "in_progress",
    kind: "personal_growth",
    custom_kind_label: null,
    importance: 4,
    template: null,
    created_at: "2026-08-01T09:00:00Z",
    updated_at: "2026-08-10T09:00:00Z",
    target_date: null,
    completed_at: null,
    milestones: [],
    connection_counts: [],
    members: [],
    activity: [],
    ...overrides,
  };
}

export function makeMilestones(
  overrides?: ProjectMilestoneLite[],
): ProjectMilestoneLite[] {
  if (overrides) return overrides;
  return [
    {
      id: "m1",
      project_id: "proj-test",
      title: "Outline",
      description: null,
      target_date: "2026-08-15T09:00:00Z",
      completed_at: null,
      status: "completed",
      sort_order: 0,
      progress_percent: 100,
      related_goal_ids: [],
      related_task_ids: [],
    },
    {
      id: "m2",
      project_id: "proj-test",
      title: "First cut",
      description: null,
      target_date: "2026-08-25T09:00:00Z",
      completed_at: null,
      status: "in_progress",
      sort_order: 1,
      progress_percent: 50,
      related_goal_ids: [],
      related_task_ids: [],
    },
    {
      id: "m3",
      project_id: "proj-test",
      title: "Polish",
      description: null,
      target_date: "2026-09-15T09:00:00Z",
      completed_at: null,
      status: "pending",
      sort_order: 2,
      progress_percent: 0,
      related_goal_ids: [],
      related_task_ids: [],
    },
  ];
}

export function makeHealthInputs(
  overrides?: Partial<Parameters<typeof deriveProjectHealth>[0]>,
): Parameters<typeof deriveProjectHealth>[0] {
  return {
    as_of: PROJECTS_FIXTURE_NOW,
    status: "in_progress",
    progress_percent: 50,
    milestone_velocity: 1,
    days_to_target: 28,
    idle_since_days: 1,
    importance: 4,
    ...overrides,
  };
}

export function makeInsightsInputs(
  overrides?: Partial<ProjectInsightsInputs>,
): ProjectInsightsInputs {
  const health = deriveProjectHealth(makeHealthInputs());
  return {
    as_of: PROJECTS_FIXTURE_NOW,
    project_id: "proj-test",
    status: "in_progress",
    importance: 4,
    health,
    milestone_status: {
      weighted_percent: 50,
      even_percent: 50,
      next_up: makeMilestones()[1] ?? null,
      status_rollup: "mixed",
      completed: 1,
      total: makeMilestones().length,
    },
    recent_activity_count_7d: 2,
    completed_milestones_7d: ["Outline"],
    ...overrides,
  };
}

export function makeSummaryInputs(
  overrides?: Partial<Parameters<typeof deriveProjectSummaries>[0]>,
): Parameters<typeof deriveProjectSummaries>[0] {
  const project = makeProjectLite();
  const milestone_status = {
    weighted_percent: 50,
    even_percent: 50,
    next_up: makeMilestones()[1] ?? null,
    status_rollup: "mixed" as const,
    completed: 1,
    total: makeMilestones().length,
  };
  const recommendations: ProjectRecommendations = deriveNextActions({
    as_of: PROJECTS_FIXTURE_NOW,
    project,
    milestone_status,
    health: deriveProjectHealth(makeHealthInputs()),
    recent_activity_count_7d: 2,
  });
  return {
    project,
    milestone_status,
    recommendations,
    completed_recent: ["Outline"],
    blockers: [],
    as_of: PROJECTS_FIXTURE_NOW,
    ...overrides,
  };
}

export function makeNextActionsInputs(
  overrides?: Partial<Parameters<typeof deriveNextActions>[0]>,
): Parameters<typeof deriveNextActions>[0] {
  const project = makeProjectLite();
  const milestone_status = {
    weighted_percent: 50,
    even_percent: 50,
    next_up: makeMilestones()[1] ?? null,
    status_rollup: "mixed" as const,
    completed: 1,
    total: makeMilestones().length,
  };
  return {
    as_of: PROJECTS_FIXTURE_NOW,
    project,
    milestone_status,
    health: deriveProjectHealth(makeHealthInputs()),
    recent_activity_count_7d: 2,
    ...overrides,
  };
}

export function makeTemplatesInputs(
  overrides?: Partial<Parameters<typeof deriveAppliedTemplate>[0]>,
): Parameters<typeof deriveAppliedTemplate>[0] {
  return {
    template: "startup_launch",
    user_prompt: null,
    as_of: PROJECTS_FIXTURE_NOW,
    status: "planning",
    ...overrides,
  };
}

export function makeEmptyStateInputs(
  overrides?: Partial<Parameters<typeof deriveProjectEmptyState>[0]>,
): Parameters<typeof deriveProjectEmptyState>[0] {
  return { projects_total: 0, ...overrides };
}

export function makeViewStateInputs(
  overrides?: Partial<Parameters<typeof deriveProjectViewState>[0]>,
): Parameters<typeof deriveProjectViewState>[0] {
  return {
    project: makeProjectLite(),
    milestone_count: 3,
    avg_tasks_per_milestone: 1,
    linked_goal_ids: [],
    user_override: null,
    ...overrides,
  };
}

export function makeSampleProjects(): Project[] {
  return SAMPLE_PROJECTS;
}

export function makeHealthForBand(
  band: ProjectHealth["band"],
): ProjectHealth {
  if (band === "healthy") {
    return {
      score: 88,
      band: "healthy",
      drivers: ["Steady on rhythm."],
      breakdown: { progress: 0, momentum: 0, deadline: 0, idle: 0 },
    };
  }
  if (band === "needs_attention") {
    return {
      score: 60,
      band: "needs_attention",
      drivers: ["A nudge would help."],
      breakdown: { progress: 8, momentum: 12, deadline: 5, idle: 0 },
    };
  }
  return {
    score: 30,
    band: "at_risk",
    drivers: ["At risk."],
    breakdown: { progress: 14, momentum: 22, deadline: 17, idle: 19 },
  };
}

export function makeSummary(): ProjectSummary {
  return deriveProjectSummaries(makeSummaryInputs());
}
