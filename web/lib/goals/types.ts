import type { Task } from "@/lib/api/tasks";

/**
 * Orovi — goal domain types.
 *
 * Sources of truth:
 *   - The Goal object mirrors the planned backend `GoalResponse`.
 *   - The Milestone object is an ordered, dated sub-objective within
 *     a goal — analogous to bookkeeping children but first-class for
 *     the goal pillar so users see them in charts and AI insights.
 *
 * Numbers that look percentage-y (`progress_percent`, `importance`,
 * `health_score`) are always 0–100 ranges. `importance` uses a
 * 1–5 user-meaningful scale; the rest are 0–100.
 *
 * Dates are ISO strings on the wire; the frontend never owns Date
 * objects across module boundaries.
 */

export const GOAL_AREAS = [
  "school",
  "career",
  "business",
  "personal_growth",
  "learning",
  "health",
  "creative",
  "custom",
] as const;
export type GoalArea = (typeof GOAL_AREAS)[number];

export const GOAL_AREA_LABEL: Record<GoalArea, string> = {
  school: "School",
  career: "Career",
  business: "Business",
  personal_growth: "Personal growth",
  learning: "Learning",
  health: "Health",
  creative: "Creative",
  custom: "Custom",
};

export const GOAL_STATUSES = [
  "active",
  "paused",
  "completed",
  "archived",
] as const;
export type GoalStatus = (typeof GOAL_STATUSES)[number];

export const GOAL_STATUS_LABEL: Record<GoalStatus, string> = {
  active: "Active",
  paused: "Paused",
  completed: "Completed",
  archived: "Archived",
};

export const MILESTONE_STATUSES = ["pending", "in_progress", "completed"] as const;
export type MilestoneStatus = (typeof MILESTONE_STATUSES)[number];

export interface Milestone {
  id: string;
  goal_id: string;
  title: string;
  description: string | null;
  /** ISO datetime — when the user wants to hit the milestone. */
  target_date: string | null;
  /** ISO datetime — when the milestone was actually completed. */
  completed_at: string | null;
  status: MilestoneStatus;
  sort_order: number;
  /** 0–100, partial progress when a milestone has subtasks. */
  progress_percent: number;
  /** Optional cross-pillar links so the goal workspace can surface
   * related tasks without a second fetch. */
  related_task_ids: string[];
}

/**
 * A `Goal` is a destination, not a checkbox.
 *
 * The optional `custom_area_label` lets users type a category that
 * does not fit the canonical 7 areas. The frontend Renders the label
 * when `area === "custom"`.
 */
export interface Goal {
  id: string;
  owner_id: string;
  household_id: string;
  title: string;
  description: string | null;
  /** The user-authored answer to "why does this matter?" — surfaced
   * on the goal workspace as the motivation panel. */
  motivation: string | null;
  area: GoalArea;
  custom_area_label: string | null;
  status: GoalStatus;
  /** 1–5 user-meaningful importance. The frontend never re-scales
   * this; the AI health-score explainer uses it as one of its inputs. */
  importance: 1 | 2 | 3 | 4 | 5;
  created_at: string;
  updated_at: string;
  /** ISO datetime — when the user wants to hit the goal. */
  target_date: string | null;
  /** ISO datetime — when the goal was actually completed. */
  completed_at: string | null;
  /** 0–100 server-computed as `weighted average of milestone progress`.
   * Treat as a hint, not as truth — the deriveHealth() function is the
   * authoritative client-side summary. */
  progress_percent: number;
  milestones: Milestone[];
  related_task_ids: string[];
  related_habit_ids: string[];
  related_note_ids: string[];
}

export interface GoalCreateInput {
  title: string;
  description?: string | null;
  motivation?: string | null;
  area: GoalArea;
  custom_area_label?: string | null;
  importance?: 1 | 2 | 3 | 4 | 5;
  target_date?: string | null;
  milestones?: { title: string; target_date?: string | null; sort_order?: number }[];
}

export interface GoalUpdateInput {
  title?: string | null;
  description?: string | null;
  motivation?: string | null;
  area?: GoalArea | null;
  custom_area_label?: string | null;
  status?: GoalStatus | null;
  importance?: 1 | 2 | 3 | 4 | 5 | null;
  target_date?: string | null;
  progress_percent?: number | null;
}

/**
 * Read-only view model the dashboard composites consume. Returning a
 * discriminated union keeps the empty/loading branches honest:
 * components never receive a half-formed `Goal | undefined`.
 */
export type GoalView =
  | { kind: "loading" }
  | { kind: "ready"; goals: Goal[] }
  | { kind: "empty" }
  | { kind: "error"; message: string };

/**
 * Convenience selector for goal pages that want a debug cross-pillar
 * view without pulling the tasks API directly.
 */
export interface GoalWithTasks {
  goal: Goal;
  tasks: Task[];
}
