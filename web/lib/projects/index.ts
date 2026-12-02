/**
 * Orovi — projects intelligence layer barrel.
 *
 * Single import path for every type, fixture, deriver, and
 * `__testables` alias the route + component code consumes.
 *
 * Mirrors the analytics + notifications barrel pattern. New
 * closed-set kinds / kinds / bands / dimensions belong in
 * `types.ts` first; this barrel just re-exports.
 */

export type {
  AppliedProjectTemplate,
  EmptyVariant,
  Project,
  ProjectActivity,
  ProjectActivityAction,
  ProjectConnectionCount,
  ProjectConnectionKind,
  ProjectEmptyState,
  ProjectHealth,
  ProjectHealthBand,
  ProjectHealthBreakdown,
  ProjectInsight,
  ProjectInsightDimension,
  ProjectLite,
  ProjectMember,
  ProjectMemberRole,
  ProjectMilestone,
  ProjectMilestoneLite,
  ProjectPreferences,
  ProjectRecommendation,
  ProjectRecommendations,
  ProjectSeverity,
  ProjectStatus,
  ProjectSummary,
  ProjectSummarySection,
  ProjectTemplateBlueprint,
  ProjectTemplateKind,
  ProjectView,
  ProjectViewState,
} from "./types";

export {
  DEFAULT_PROJECT_PREFS,
  PROJECT_ACTIVITY_ACTIONS,
  PROJECT_CONNECTION_KINDS,
  PROJECT_HEALTH_BANDS,
  PROJECT_HEALTH_COLOR_HINT,
  PROJECT_HEALTH_DESCRIPTION,
  PROJECT_HEALTH_LABEL,
  PROJECT_INSIGHT_DIMENSIONS,
  PROJECT_KIND_LABEL,
  PROJECT_KINDS,
  PROJECT_MEMBER_ROLES,
  PROJECT_PREF_ADVICE,
  PROJECT_PREF_LABEL,
  PROJECT_SEVERITIES,
  PROJECT_SEVERITY_ORDER,
  PROJECT_STATUSES,
  PROJECT_STATUS_LABEL,
  PROJECT_TEMPLATE_DEFAULT_KIND,
  PROJECT_TEMPLATE_LABEL,
  PROJECT_TEMPLATES,
  PROJECT_VIEWS,
  PROJECT_VIEW_LABEL,
  PROJECTS_FIXTURE_DAY_MS,
  PROJECTS_FIXTURE_NOW,
  PROJECTS_PRIVACY_STATEMENT,
  PROJECTS_VELOCITY_ANCHOR,
  PROJECTS_WEEK_DAYS,
  PROJECTS_WEEK_MS,
  VIEWS_FIRST_CLASS,
  VIEWS_SECONDARY,
} from "./types";

export {
  SAMPLE_EMPTY_STATES,
  SAMPLE_HEALTH,
  SAMPLE_INSIGHTS,
  SAMPLE_NEXT_ACTIONS,
  SAMPLE_PREF_VARIANTS,
  SAMPLE_PROJECTS,
  SAMPLE_REC_VIEW_STATE,
  SAMPLE_SUMMARY,
  TEMPLATE_CATALOG,
  __projects_fixtures,
  activeProjects,
  completedProjects,
  countProjects,
  daysAgo as daysAgoFromFixture,
  fromNow,
  isFirstClassView,
  isHealthBand,
  isInsightDimension,
  isProjectView,
  isTemplateKind,
  pausedProjects,
  projectsByHealth,
  windowLabel,
} from "./fixtures";
export type {
  ProjectTemplateTaskBlueprint,
  ProjectTemplateMilestoneBlueprint,
} from "./types";

export {
  deriveProjectHealth,
  __testables as projectHealthInternals,
  __PROJECT_HEALTH_BANDS as __projectHealthBands,
} from "./derive-project-health";

export {
  deriveMilestoneProjectStatus,
  __testables as milestoneStatusInternals,
  __pmilestone,
  type MilestoneProjectStatus,
} from "./derive-milestone-status";

export {
  deriveProjectInsights,
  __testables as projectInsightsInternals,
  __PROJECT_INSIGHT_DIMENSIONS as __projectInsightsDimensions,
  type DeriveProjectInsightsInputs,
} from "./derive-project-insights";

export {
  deriveProjectSummaries,
  __testables as projectSummariesInternals,
  __PROJECT_HEALTH_LABEL,
  type DeriveProjectSummariesInputs,
} from "./derive-project-summaries";

export {
  deriveNextActions,
  __testables as nextActionsInternals,
  type DeriveNextActionsInputs,
} from "./derive-next-actions";

export {
  deriveAppliedTemplate,
  isKnownTemplate,
  listCatalogBlueprints,
  __TEMPLATE_BLUEPRINT_TITLES as __templateBlueprintTitles,
  __TEMPLATE_CATALOG as __templateCatalog,
  __testables as templatesInternals,
  type DeriveTemplatesInputs,
} from "./derive-templates";

export {
  deriveProjectEmptyState,
  variantFor,
  __testables as emptyStateInternals,
  type DeriveProjectEmptyStateInputs,
} from "./derive-empty-state";

export {
  deriveProjectViewState,
  __testables as viewStateInternals,
  type DeriveProjectViewStateInputs,
} from "./derive-view-state";
