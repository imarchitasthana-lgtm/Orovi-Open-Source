/**
 * Orovi — projects / `derive-project-summaries.ts`.
 *
 * Pure composer — never imports other derivers. Takes typed inputs
 * for `ProjectLite` + `MilestoneProjectStatus` + `ProjectRecommendations`
 * and returns the `ProjectSummary` view-model the report card and
 * workspace summary render.
 */

import {
  PROJECT_HEALTH_LABEL,
  type ProjectLite,
  type ProjectSummary,
  type ProjectSummarySection,
} from "./types";

import type { MilestoneProjectStatus } from "./derive-milestone-status";
import type { ProjectRecommendations } from "./types";

export interface DeriveProjectSummariesInputs {
  project: ProjectLite;
  milestone_status: MilestoneProjectStatus;
  recommendations: ProjectRecommendations;
  /** Strings the caller already pulled from completed milestones. */
  completed_recent: string[];
  /** Optional identified blockers; if omitted, derive from milestones. */
  blockers?: ProjectSummarySection[];
  /** Optional override for the timeline prediction. */
  timeline_prediction?: ProjectSummarySection;
  as_of: string;
}

export function deriveProjectSummaries(
  inputs: DeriveProjectSummariesInputs,
): ProjectSummary {
  const status_line = composeStatusLine(inputs.project, inputs.milestone_status);

  const status_detail = composeStatusDetail(inputs);
  const completed_recent = inputs.completed_recent.slice(0, 3);
  const current_blockers = inputs.blockers ?? composeBlockers(inputs);
  const timeline_prediction =
    inputs.timeline_prediction ?? composeTimelinePrediction(inputs);

  const next_actions = inputs.recommendations.recommendations.slice(0, 3).map(
    (r) => r.title,
  );

  return {
    project_id: inputs.project.id,
    status_line,
    generated_at: inputs.as_of,
    status_detail,
    completed_recent,
    current_blockers,
    timeline_prediction,
    next_actions,
  };
}

function composeStatusLine(
  project: ProjectLite,
  status: MilestoneProjectStatus,
): string {
  const statusLabel = labelForProjectStatus(project.status);
  const completed = status.completed;
  const total = status.total;
  return `${statusLabel} · ${completed} of ${total} milestone${total === 1 ? "" : "s"} ${
    project.status === "completed" ? "complete" : "on the path"
  }`;
}

function composeStatusDetail(
  inputs: DeriveProjectSummariesInputs,
): ProjectSummarySection[] {
  const sections: ProjectSummarySection[] = [];
  if (inputs.project.status === "completed") {
    return [
      {
        headline: "Project complete",
        body: "Mark it archived or keep it visible as a story.",
        cta: { label: "Open settings", href: `/projects/${inputs.project.id}/settings` },
      },
    ];
  }
  if (inputs.milestone_status.next_up) {
    const next = inputs.milestone_status.next_up;
    sections.push({
      headline: `Next: ${next.title}`,
      body:
        next.target_date
          ? `Due ${
              next.target_date < inputs.as_of
                ? `${diffDays(next.target_date, inputs.as_of)} days ago`
                : `in ${diffDays(inputs.as_of, next.target_date)} days`
            }. Pick a single focus block to close the loop.`
          : `No fixed target date. Pick a single focus block to close the loop.`,
      cta: { label: "Open milestone", href: `/projects/${inputs.project.id}?m=${next.id}` },
    });
  }
  if (sections.length === 0 && inputs.project.status === "planning") {
    sections.push({
      headline: "Pick a small first deliverable",
      body: "Planning projects stall — the shortest path out is one shipped output.",
      cta: { label: "Browse templates", href: "/projects/templates" },
    });
  }
  return sections;
}

function composeBlockers(
  inputs: DeriveProjectSummariesInputs,
): ProjectSummarySection[] {
  if (inputs.milestone_status.next_up?.target_date) {
    const target = inputs.milestone_status.next_up.target_date;
    const dl = diffDays(inputs.as_of, target);
    if (dl < 0) {
      return [
        {
          headline: `${inputs.milestone_status.next_up.title} is past its target`,
          body: `It was due ${Math.abs(dl)} day${Math.abs(dl) === 1 ? "" : "s"} ago. Push the date or finish the work.`,
        },
      ];
    }
  }
  return [];
}

function composeTimelinePrediction(
  inputs: DeriveProjectSummariesInputs,
): ProjectSummarySection {
  const project = inputs.project;
  if (!project.target_date) {
    return {
      headline: "No fixed target date yet",
      body: "Optional — pinning one helps momentum read clearly.",
    };
  }
  if (project.status === "completed") {
    return {
      headline: "Project is complete",
      body: "Closure is in the journal.",
    };
  }
  const dlTotal = diffDays(inputs.as_of, project.target_date);
  if (dlTotal < 0) {
    return {
      headline: `Past target by ${Math.abs(dlTotal)} day${Math.abs(dlTotal) === 1 ? "" : "s"}`,
      body: "Push the date or reshape scope — both are honest moves.",
    };
  }
  if (dlTotal <= 14) {
    return {
      headline: `Tight window · ${dlTotal} day${dlTotal === 1 ? "" : "s"} to target`,
      body: "Trim scope to what truly matters.",
    };
  }
  return {
    headline: `On schedule · ${dlTotal} days to target`,
    body: "Keep the cadence.",
  };
}

function labelForProjectStatus(
  status: ProjectLite["status"],
): string {
  switch (status) {
    case "planning":
      return "Planning";
    case "in_progress":
      return "In progress";
    case "paused":
      return "Paused";
    case "completed":
      return "Completed";
    case "archived":
      return "Archived";
  }
}

function diffDays(anchorIso: string, iso: string): number {
  const a = new Date(anchorIso).getTime();
  const b = new Date(iso).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.floor((b - a) / (24 * 60 * 60 * 1000));
}

/** Test-only export. */
export const __testables = {
  deriveProjectSummaries,
  composeStatusLine,
  composeStatusDetail,
  composeBlockers,
  composeTimelinePrediction,
};

// Reach-through so the closed-set labels stay reachable.
export const __PROJECT_HEALTH_LABEL = PROJECT_HEALTH_LABEL;
