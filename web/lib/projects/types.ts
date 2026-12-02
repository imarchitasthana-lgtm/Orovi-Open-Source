/**
 * Orovi — projects / life-workspace layer types.
 *
 * The 9th cross-cutting pillar. A workspace for any meaningful
 * effort: building a startup, studying for exams, learning a skill,
 * creating a game, planning a trip, personal improvement, creative
 * work. NOT corporate project management.
 *
 * Design contract (locked):
 *   - 5 statuses × 10 kinds = 5 × 10 workspace grid (no extra
 *     "intent" axis — intent is subsumed by kind)
 *   - 3 plain health bands: `healthy` / `needs_attention` / `at_risk`
 *     (operational language, not introspective prose)
 *   - 4 first-class views: `list` / `kanban` / `roadmap`; the rest
 *     (`timeline` / `calendar` / `mind_map`) live behind a "More
 *     views" dropdown
 *   - 8 templates (`startup_launch` … `personal_event`) + `custom`
 *   - Pinned calendar: 2026-08-13T09:00:00Z (Thursday morning, 3
 *     days after analytics' 2026-08-10 anchor)
 *   - Projects OWN their own `ProjectMilestone` list — distinct
 *     from `Goal.milestones[]` which are "Outcomes" (results).
 *     Project milestones are "Deliverables" (outputs).
 *   - Collaboration slot is RESERVED (`ProjectMemberRole` and
 *     `ProjectActivity`) but no UI consumers in v1.
 *   - Privacy pledge mirrors the analytics layer ('compare only
 *     to past self, never expose stats to a global leaderboard').
 *
 * Pure type module — no runtime exports beyond frozen constants.
 */

// ──────────────────────────────────────────────────────────────────────────
// Pinned fixture calendar
// ──────────────────────────────────────────────────────────────────────────

export const PROJECTS_FIXTURE_NOW = "2026-08-13T09:00:00.000Z" as const;
export const PROJECTS_FIXTURE_DAY_MS = 24 * 60 * 60 * 1000;
export const PROJECTS_WEEK_DAYS = 7;
export const PROJECTS_WEEK_MS = PROJECTS_WEEK_DAYS * PROJECTS_FIXTURE_DAY_MS;

/** Velocity anchor (mirrors goals/analytics): 1 milestone/week ≈ healthy. */
export const PROJECTS_VELOCITY_ANCHOR = 3;

// ──────────────────────────────────────────────────────────────────────────
// Closed-set taxonomies
// ──────────────────────────────────────────────────────────────────────────

export const PROJECT_STATUSES = [
  "planning",
  "in_progress",
  "paused",
  "completed",
  "archived",
] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const PROJECT_STATUS_LABEL: Record<ProjectStatus, string> = {
  planning: "Planning",
  in_progress: "In progress",
  paused: "Paused",
  completed: "Completed",
  archived: "Archived",
};

export const PROJECT_KINDS = [
  "school",
  "career",
  "business",
  "personal_growth",
  "learning",
  "health",
  "creative",
  "custom",
  "trip",
  "event",
] as const;
export type ProjectKind = (typeof PROJECT_KINDS)[number];

export const PROJECT_KIND_LABEL: Record<ProjectKind, string> = {
  school: "School",
  career: "Career",
  business: "Business",
  personal_growth: "Personal growth",
  learning: "Learning",
  health: "Health",
  creative: "Creative",
  custom: "Custom",
  trip: "Trip",
  event: "Life event",
};

export const PROJECT_HEALTH_BANDS = [
  "healthy",
  "needs_attention",
  "at_risk",
] as const;
export type ProjectHealthBand = (typeof PROJECT_HEALTH_BANDS)[number];

export const PROJECT_HEALTH_LABEL: Record<ProjectHealthBand, string> = {
  healthy: "Healthy",
  needs_attention: "Needs attention",
  at_risk: "At risk",
};
export const PROJECT_HEALTH_DESCRIPTION: Record<ProjectHealthBand, string> = {
  healthy: "Work is moving on rhythm. Nothing urgently asks for attention.",
  needs_attention: "Some signals warrant a small push this week.",
  at_risk: "The project is stalling or its deadline is in jeopardy.",
};

/** Color hint (text + color pairing, never color-alone). */
export const PROJECT_HEALTH_COLOR_HINT: Record<ProjectHealthBand, "celebrate" | "active" | "notice"> = {
  healthy: "celebrate",
  needs_attention: "active",
  at_risk: "notice",
};

export const PROJECT_VIEWS = [
  "list",
  "kanban",
  "roadmap",
  "timeline",
  "calendar",
  "mind_map",
] as const;
export type ProjectView = (typeof PROJECT_VIEWS)[number];

export const PROJECT_VIEW_LABEL: Record<ProjectView, string> = {
  list: "List",
  kanban: "Kanban",
  roadmap: "Roadmap",
  timeline: "Timeline",
  calendar: "Calendar",
  mind_map: "Mind map",
};

/** First-class views ship in the workspace tab strip.
 *  The rest hide behind a "More views" dropdown in v1. */
export const VIEWS_FIRST_CLASS: readonly ProjectView[] = [
  "list",
  "kanban",
  "roadmap",
] as const;
export const VIEWS_SECONDARY: readonly ProjectView[] = [
  "timeline",
  "calendar",
  "mind_map",
] as const;

export const PROJECT_TEMPLATES = [
  "startup_launch",
  "study_plan",
  "research_project",
  "creative_project",
  "habit_change",
  "learning_roadmap",
  "trip_plan",
  "personal_event",
  "custom",
] as const;
export type ProjectTemplateKind = (typeof PROJECT_TEMPLATES)[number];

export const PROJECT_TEMPLATE_LABEL: Record<ProjectTemplateKind, string> = {
  startup_launch: "Startup launch",
  study_plan: "Study plan",
  research_project: "Research project",
  creative_project: "Creative project",
  habit_change: "Habit change",
  learning_roadmap: "Learning roadmap",
  trip_plan: "Trip plan",
  personal_event: "Life event",
  custom: "Custom",
};

export const PROJECT_TEMPLATE_DEFAULT_KIND: Record<ProjectTemplateKind, ProjectKind> = {
  startup_launch: "business",
  study_plan: "school",
  research_project: "learning",
  creative_project: "creative",
  habit_change: "health",
  learning_roadmap: "learning",
  trip_plan: "trip",
  personal_event: "event",
  custom: "personal_growth",
};

export const PROJECT_SEVERITIES = ["urgent", "advisory", "info"] as const;
export type ProjectSeverity = (typeof PROJECT_SEVERITIES)[number];
export const PROJECT_SEVERITY_ORDER: Record<ProjectSeverity, number> = {
  urgent: 0,
  advisory: 1,
  info: 2,
};

export const PROJECT_INSIGHT_DIMENSIONS = [
  "progress",
  "blocker",
  "momentum",
  "suggestion",
  "celebration",
] as const;
export type ProjectInsightDimension =
  (typeof PROJECT_INSIGHT_DIMENSIONS)[number];

export const PROJECT_MEMBER_ROLES = ["owner", "editor", "viewer"] as const;
export type ProjectMemberRole = (typeof PROJECT_MEMBER_ROLES)[number];

export const PROJECT_ACTIVITY_ACTIONS = [
  "create",
  "edit",
  "comment",
  "view",
] as const;
export type ProjectActivityAction =
  (typeof PROJECT_ACTIVITY_ACTIONS)[number];

export const EMPTY_VARIANTS = [
  "no_project",
  "first_project",
  "multi_project",
] as const;
export type EmptyVariant = (typeof EMPTY_VARIANTS)[number];

/** Milestone status — distinct from goal outcome statuses. */
export const MILESTONE_STATUSES = ["pending", "in_progress", "completed"] as const;
export type MilestoneStatus = (typeof MILESTONE_STATUSES)[number];
export const MILESTONE_STATUS_LABEL: Record<MilestoneStatus, string> = {
  pending: "Pending",
  in_progress: "In progress",
  completed: "Completed",
};

/** Recommendation windows for the AI project manager. */
export const RECOMMENDATION_WINDOWS = ["today", "this_week", "later"] as const;
export type RecommendationWindow = (typeof RECOMMENDATION_WINDOWS)[number];
export const RECOMMENDATION_WINDOW_LABEL: Record<RecommendationWindow, string> = {
  today: "Today",
  this_week: "This week",
  later: "Later",
};

/** Energy category for template task blueprints (mirrors tasks pillar). */
export const TEMPLATE_TASK_ENERGIES = ["deep_focus", "light", "admin"] as const;
export type TemplateTaskEnergy = (typeof TEMPLATE_TASK_ENERGIES)[number];
export const TEMPLATE_TASK_ENERGY_LABEL: Record<TemplateTaskEnergy, string> = {
  deep_focus: "Deep focus",
  light: "Light",
  admin: "Admin",
};

/** Connection kinds — when a project is mentioned by other pillars. */
export const PROJECT_CONNECTION_KINDS = [
  "task",
  "note",
  "memory",
  "journal",
] as const;
export type ProjectConnectionKind = (typeof PROJECT_CONNECTION_KINDS)[number];

// ──────────────────────────────────────────────────────────────────────────
// Privacy pledge
// ──────────────────────────────────────────────────────────────────────────

export const PROJECTS_PRIVACY_STATEMENT =
  "Orovi never compares your project to anyone else's. Insights are computed against your past cadence and stay on your device.";

// ──────────────────────────────────────────────────────────────────────────
// Domain types
// ──────────────────────────────────────────────────────────────────────────

// Aliases preserved for consumers that import the old names; the
// derivers accept the full shapes, so an alias is safe and keeps the
// public barrel stable.
export type ProjectMilestoneLite = ProjectMilestone;

export interface ProjectMilestone {
  id: string;
  project_id: string;
  /** Deliverable-style title (distinct from goal outcomes). */
  title: string;
  description: string | null;
  target_date: string | null;
  completed_at: string | null;
  status: MilestoneStatus;
  sort_order: number;
  /** 0–100, partial progress when a milestone has subtasks. */
  progress_percent: number;
  related_goal_ids: string[];
  related_task_ids: string[];
}

export interface ProjectConnectionCount {
  kind: ProjectConnectionKind;
  count: number;
  last_activity_at: string | null;
}

export interface ProjectActivity {
  id: string;
  project_id: string;
  actor_id: string;
  action: ProjectActivityAction;
  /** ISO datetime. */
  created_at: string;
  /** Optional payload (depending on action). */
  payload?: Record<string, string | number | boolean | null>;
}

export interface ProjectMember {
  user_id: string;
  role: ProjectMemberRole;
  /** ISO datetime. */
  joined_at: string;
}

export interface Project {
  id: string;
  owner_id: string;
  title: string;
  description: string | null;
  /** The user-authored answer to "why does this matter?". */
  motivation: string | null;
  status: ProjectStatus;
  kind: ProjectKind;
  custom_kind_label: string | null;
  /** 1–5 user-meaningful importance (mirrors goals' field). */
  importance: 1 | 2 | 3 | 4 | 5;
  template: ProjectTemplateKind | null;
  created_at: string;
  updated_at: string;
  target_date: string | null;
  completed_at: string | null;
  milestones: ProjectMilestone[];
  /** Optional top-k counts from the workspace feed — kept implicit
   *  for grid-card rendering speed. */
  connection_counts: ProjectConnectionCount[];
  members: ProjectMember[];
  /** Optional activity log (reserved; no consumers in v1). */
  activity: ProjectActivity[];
}

// Preserved alias — derivers historically took a "lite" project shape;
// they accept the full Project, so the alias keeps the public barrel
// stable without a second copy of the shape.
export type ProjectLite = Project;

// ──────────────────────────────────────────────────────────────────────────
// Health
// ──────────────────────────────────────────────────────────────────────────

export interface ProjectHealthBreakdown {
  /** Risk contribution from progress shortfall. 0–25. */
  progress: number;
  /** Risk from stalling momentum. 0–25. */
  momentum: number;
  /** Risk from deadline proximity. 0–25. */
  deadline: number;
  /** Risk from idle (long silence since last update). 0–25. */
  idle: number;
}

export interface ProjectHealth {
  /** 0–100. Higher = healthier. Anchored at PROJECTS_VELOCITY_ANCHOR. */
  score: number;
  band: ProjectHealthBand;
  drivers: string[];
  breakdown: ProjectHealthBreakdown;
}

// ──────────────────────────────────────────────────────────────────────────
// Insights
// ──────────────────────────────────────────────────────────────────────────

export interface ProjectInsight {
  id: string;
  dimension: ProjectInsightDimension;
  severity: ProjectSeverity;
  title: string;
  body: string;
  /** Why this appeared (mirrors analytics' `reason` field). */
  reason: string;
  cta?: { label: string; href: string };
}

// ──────────────────────────────────────────────────────────────────────────
// Project summary (composer-style sections)
// ──────────────────────────────────────────────────────────────────────────

export interface ProjectSummarySection {
  headline: string;
  body: string;
  cta?: { label: string; href: string };
}

export interface ProjectSummary {
  project_id: string;
  status_line: string;
  generated_at: string;
  status_detail: ProjectSummarySection[];
  completed_recent: string[];
  current_blockers: ProjectSummarySection[];
  timeline_prediction: ProjectSummarySection;
  next_actions: string[];
}

// ──────────────────────────────────────────────────────────────────────────
// Next actions (the AI PM's primary output)
// ──────────────────────────────────────────────────────────────────────────

export interface ProjectRecommendation {
  title: string;
  rationale: string;
  href: string;
  /** Estimated minutes the user should budget. */
  estimated_minutes: number;
  /** Suggested calendar window. */
  window: RecommendationWindow;
}

export interface ProjectRecommendations {
  project_id: string;
  recommendations: ProjectRecommendation[];
  generated_at: string;
  /** Short rationale for "why these three". */
  rationale_short: string;
}

// ──────────────────────────────────────────────────────────────────────────
// Empty state
// ──────────────────────────────────────────────────────────────────────────

export interface ProjectEmptyState {
  variant: EmptyVariant;
  headline: string;
  body: string;
  primary_cta: { label: string; href: string };
  secondary_cta?: { label: string; href: string };
  /** Total projects in the system (drives the variant). */
  projects_total: number;
}

// ──────────────────────────────────────────────────────────────────────────
// View-state composer
// ──────────────────────────────────────────────────────────────────────────

export interface ProjectViewState {
  project_id: string;
  /** Recommended primary view (one of `VIEWS_FIRST_CLASS`). */
  primary: ProjectView;
  /** Backup view if the user dismisses the recommendation. */
  fallback: ProjectView;
  /** 1-sentence rationale for the recommendation. */
  rationale: string;
}

// ──────────────────────────────────────────────────────────────────────────
// Templates (catalog + input suggestions)
// ──────────────────────────────────────────────────────────────────────────

export interface ProjectTemplateMilestoneBlueprint {
  title: string;
  description: string;
  /** Days from project creation; null = no fixed target. */
  target_offset_days: number | null;
}

export interface ProjectTemplateTaskBlueprint {
  title: string;
  estimated_minutes: number;
  /** Optional energy category (mirrors tasks/lib/energy-recommend). */
  energy: TemplateTaskEnergy;
}

export interface ProjectTemplateBlueprint {
  kind: ProjectTemplateKind;
  description: string;
  default_kind: ProjectKind;
  milestones: ProjectTemplateMilestoneBlueprint[];
  tasks: ProjectTemplateTaskBlueprint[];
  suggested_resources: string[];
}

export interface AppliedProjectTemplate {
  template: ProjectTemplateKind;
  title_suggestion: string;
  motivation_prompt: string;
  milestones: ProjectTemplateMilestoneBlueprint[];
  tasks: ProjectTemplateTaskBlueprint[];
  generated_at: string;
}

// ──────────────────────────────────────────────────────────────────────────
// Preferences (settings card)
// ──────────────────────────────────────────────────────────────────────────

export interface ProjectPreferences {
  enabled: boolean;
  /** Show AI PM weekly summary in the inbox. */
  weekly_summary_enabled: boolean;
  /** Default workspace view when one isn't inferred. */
  default_view: ProjectView;
  /** Allow AI to propose new projects from natural-language triggers. */
  ai_propose_from_nl: boolean;
  /** Auto-group related journal entries under matching projects. */
  auto_group_journal: boolean;
}

export const DEFAULT_PROJECT_PREFS: ProjectPreferences = {
  enabled: true,
  weekly_summary_enabled: true,
  default_view: "list",
  ai_propose_from_nl: false,
  auto_group_journal: true,
} as const;

export const PROJECT_PREF_LABEL: Record<keyof ProjectPreferences, string> = {
  enabled: "Enable projects workspace",
  weekly_summary_enabled: "Include project summary in inbox",
  default_view: "Default workspace view",
  ai_propose_from_nl: "Let Orovi propose projects from natural language",
  auto_group_journal: "Auto-group journal entries by project",
};

export const PROJECT_PREF_ADVICE: Record<keyof ProjectPreferences, string> = {
  enabled:
    "Turn this off and the /projects route family returns to a quiet placeholder. Other pillars are unaffected.",
  weekly_summary_enabled:
    "The Monday brief includes a one-line project summary section when at least one project moved this week.",
  default_view:
    "Orovi picks a default view for new projects. Override here to always land on List, Kanban, or Roadmap.",
  ai_propose_from_nl:
    "When on, writing 'I want to launch a podcast' in any inbox prompt drafts a new project for your review.",
  auto_group_journal:
    "When on, journal entries mentioning a project's title are surfaced in that project's workspace feed. Default on.",
};
