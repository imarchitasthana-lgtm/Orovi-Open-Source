import { isoDateTimeSchema } from "@/lib/validation/common";
import { z } from "zod";

import { apiCall } from "@/lib/api/client";
import { getGoalEvidence, type GoalEvidence } from "@/lib/api/records";
import { queryKeys } from "@/lib/api/query-keys";

/**
 * Orovi — goals API + Zod schema.
 *
 * Mirrors `lib/api/tasks.ts` so every domain in the app shares
 * one call shape and one cache-key convention:
 *
 *   - `listGoals()` — list every goal for the authenticated
 *     principal. Returns `Goal[]`.
 *   - `getGoal(id)` — fetch a single goal.
 *   - `createGoal(input)` — POST a new goal.
 *   - `updateGoal(id, input)` — PATCH an existing goal.
 *   - `deleteGoal(id)` — DELETE a goal (204 No Content).
 *
 * Schema is OPTIONAL-rich: every field the backend might not
 * have shipped yet is nullable or optional so the goal page
 * still renders gracefully under partial deployments.
 */

export const goalAreaSchema = z.enum([
  "school",
  "career",
  "business",
  "personal_growth",
  "learning",
  "health",
  "creative",
  "custom",
]);

export const goalStatusSchema = z.enum([
  "active",
  "paused",
  "completed",
  "archived",
]);

export const milestoneStatusSchema = z.enum([
  "pending",
  "in_progress",
  "completed",
]);

export const milestoneSchema = z.object({
  id: z.string().uuid(),
  goal_id: z.string().uuid(),
  title: z.string(),
  description: z.string().nullable(),
  target_date: isoDateTimeSchema.nullable(),
  completed_at: isoDateTimeSchema.nullable(),
  status: milestoneStatusSchema,
  sort_order: z.number(),
  progress_percent: z.number(),
  related_task_ids: z.array(z.string().uuid()),
});

export const goalSchema = z.object({
  id: z.string().uuid(),
  owner_id: z.string().uuid(),
  household_id: z.string().uuid(),
  title: z.string(),
  description: z.string().nullable(),
  motivation: z.string().nullable(),
  area: goalAreaSchema,
  custom_area_label: z.string().nullable(),
  status: goalStatusSchema,
  importance: z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
  ]),
  created_at: isoDateTimeSchema,
  updated_at: isoDateTimeSchema,
  target_date: isoDateTimeSchema.nullable(),
  completed_at: isoDateTimeSchema.nullable(),
  progress_percent: z.number(),
  milestones: z.array(milestoneSchema),
  related_task_ids: z.array(z.string().uuid()),
  related_habit_ids: z.array(z.string().uuid()),
  related_note_ids: z.array(z.string().uuid()),
});

export type GoalAreaWire = z.infer<typeof goalAreaSchema>;
export type GoalStatusWire = z.infer<typeof goalStatusSchema>;
export type MilestoneStatusWire = z.infer<typeof milestoneStatusSchema>;
export type MilestoneWire = z.infer<typeof milestoneSchema>;
export type GoalWire = z.infer<typeof goalSchema>;

export interface MilestoneCreateInput {
  title: string;
  description?: string | null;
  target_date?: string | null;
  sort_order?: number;
}

export interface MilestoneUpdateInput {
  title?: string | null;
  description?: string | null;
  target_date?: string | null;
  status?: MilestoneStatusWire | null;
  progress_percent?: number | null;
  sort_order?: number | null;
}

export interface GoalCreateInputBody {
  title: string;
  description?: string | null;
  motivation?: string | null;
  area: GoalAreaWire;
  custom_area_label?: string | null;
  importance?: 1 | 2 | 3 | 4 | 5;
  target_date?: string | null;
  milestones?: MilestoneCreateInput[];
}

export interface GoalUpdateInputBody {
  title?: string | null;
  description?: string | null;
  motivation?: string | null;
  area?: GoalAreaWire | null;
  custom_area_label?: string | null;
  status?: GoalStatusWire | null;
  importance?: 1 | 2 | 3 | 4 | 5 | null;
  target_date?: string | null;
  progress_percent?: number | null;
}

/** List every goal owned by the authenticated principal. */
export async function listGoals(signal?: AbortSignal): Promise<GoalWire[]> {
  return apiCall<GoalWire[]>({
    path: "/api/v1/goals",
    method: "GET",
    schema: z.array(goalSchema),
    signal,
  });
}

/** Fetch a single goal by id. */
export async function getGoal(id: string, signal?: AbortSignal): Promise<GoalWire> {
  return apiCall<GoalWire>({
    path: `/api/v1/goals/${id}`,
    method: "GET",
    schema: goalSchema,
    signal,
  });
}

/** Create a new goal. */
export async function createGoal(
  input: GoalCreateInputBody,
  signal?: AbortSignal,
): Promise<GoalWire> {
  return apiCall<GoalWire>({
    path: "/api/v1/goals",
    method: "POST",
    body: input,
    schema: goalSchema,
    signal,
  });
}

/** Update an existing goal. */
export async function updateGoal(
  id: string,
  input: GoalUpdateInputBody,
  signal?: AbortSignal,
): Promise<GoalWire> {
  return apiCall<GoalWire>({
    path: `/api/v1/goals/${id}`,
    method: "PATCH",
    body: input,
    schema: goalSchema,
    signal,
  });
}

/** Delete a goal. */
export async function deleteGoal(id: string, signal?: AbortSignal): Promise<void> {
  return apiCall<void>({
    path: `/api/v1/goals/${id}`,
    method: "DELETE",
    schema: z.any(),
    signal,
  });
}

/** Create a milestone on an existing goal. */
export async function createMilestone(
  goalId: string,
  input: MilestoneCreateInput,
  signal?: AbortSignal,
): Promise<MilestoneWire> {
  return apiCall<MilestoneWire>({
    path: `/api/v1/goals/${goalId}/milestones`,
    method: "POST",
    body: input,
    schema: milestoneSchema,
    signal,
  });
}

/** Update a milestone (status, title, progress, ordering). */
export async function updateMilestone(
  goalId: string,
  milestoneId: string,
  input: MilestoneUpdateInput,
  signal?: AbortSignal,
): Promise<MilestoneWire> {
  return apiCall<MilestoneWire>({
    path: `/api/v1/goals/${goalId}/milestones/${milestoneId}`,
    method: "PATCH",
    body: input,
    schema: milestoneSchema,
    signal,
  });
}

/** Delete a milestone from a goal. */
export async function deleteMilestone(
  goalId: string,
  milestoneId: string,
  signal?: AbortSignal,
): Promise<void> {
  return apiCall<void>({
    path: `/api/v1/goals/${goalId}/milestones/${milestoneId}`,
    method: "DELETE",
    schema: z.any(),
    signal,
  });
}

/** Apply a full ordering to a goal's milestones. */
export async function reorderMilestones(
  goalId: string,
  milestoneIds: string[],
  signal?: AbortSignal,
): Promise<MilestoneWire[]> {
  return apiCall<MilestoneWire[]>({
    path: `/api/v1/goals/${goalId}/milestones/order`,
    method: "PUT",
    body: { milestone_ids: milestoneIds },
    schema: z.array(milestoneSchema),
    signal,
  });
}

/** Get all evidence linked to a goal for achievement visualization. */
export async function getGoalEvidenceApi(goalId: string, signal?: AbortSignal): Promise<GoalEvidence> {
  return getGoalEvidence(goalId, signal);
}

/** TanStack Query key for the goals list. */
export const goalsQueryKey = queryKeys.goals.list();

/** TanStack Query key for a single goal. */
export function goalDetailQueryKey(id: string) {
  return queryKeys.goals.detail(id);
}
