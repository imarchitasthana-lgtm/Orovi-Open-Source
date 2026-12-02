/**
 * Orovi — projects barrel for components.
 *
 * Re-exports every composite the `/projects`, `/projects/new`,
 * `/projects/templates`, `/projects/[id]`, and
 * `/projects/[id]/settings` routes consume.
 *
 * Feature code imports from `@/components/projects`. Don't import
 * from individual files; the barrel keeps the surface auditable.
 */

export type { ProjectCardProps } from "./project-card";
export { ProjectCard } from "./project-card";
export type { ProjectCoverProps } from "./project-cover";
export { ProjectCover } from "./project-cover";
export type { ProjectEmptyProps } from "./project-empty";
export { ProjectEmpty } from "./project-empty";
export type { ProjectHealthBadgeProps } from "./project-health-badge";
export { ProjectHealthBadge } from "./project-health-badge";
export type { ProjectInsightStripProps } from "./project-insight-strip";
export { ProjectInsightStrip } from "./project-insight-strip";
export type { ProjectKanbanBoardProps } from "./project-kanban-board";
export { ProjectKanbanBoard } from "./project-kanban-board";
export type { ProjectMilestoneMapProps } from "./project-milestone-map";
export { ProjectMilestoneMap } from "./project-milestone-map";
export type { ProjectMilestoneRowProps } from "./project-milestone-row";
export { ProjectMilestoneRow } from "./project-milestone-row";
export type { ProjectRecommendationsCardProps } from "./project-recommendations-card";
export { ProjectRecommendationsCard } from "./project-recommendations-card";
export type { ProjectShellProps } from "./project-shell";
export { ProjectShell, projectStatusLabel } from "./project-shell";
export type { ProjectSummaryCardProps } from "./project-summary-card";
export { ProjectSummaryCard } from "./project-summary-card";
export type { ProjectTemplatesCardProps } from "./project-templates-card";
export { ProjectTemplatesCard } from "./project-templates-card";
export type { ProjectTimelineStripProps } from "./project-timeline-strip";
export { ProjectTimelineStrip } from "./project-timeline-strip";
export type { ProjectTemplatesCardKinds } from "./project-templates-card";
