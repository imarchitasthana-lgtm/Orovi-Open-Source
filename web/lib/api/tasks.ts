import { isoDateTimeSchema } from "@/lib/validation/common";
import { z } from "zod";

import { apiCall } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";

/**
 * Orovi — task domain types and API.
 *
 * Mirrors the backend `TaskResponse` / `SubtaskResponse` Pydantic DTOs.
 * Dates are ISO strings on the wire; consumers can convert with
 * `toDate()` from `@/lib/utils/date`.
 */

export const taskPrioritySchema = z.enum(["low", "medium", "high"]);
export const taskStatusSchema = z.enum(["pending", "in_progress", "completed", "archived"]);

export const subtaskSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  is_completed: z.boolean(),
  sort_order: z.number(),
});

export const taskSchema = z.object({
  id: z.string().uuid(),
  household_id: z.string().uuid(),
  owner_id: z.string().uuid(),
  created_by_id: z.string().uuid(),
  assigned_to_id: z.string().uuid(),
  title: z.string(),
  description: z.string().nullable(),
  task_type: z.string(),
  priority: taskPrioritySchema,
  status: taskStatusSchema,
  deadline: isoDateTimeSchema.nullable(),
  estimated_minutes: z.number().nullable(),
  progress_percent: z.number(),
  recurrence_freq: z.string(),
  recurrence_timezone: z.string().optional(),
  dependency_ids: z.array(z.string().uuid()).optional(),
  blocked_by_ids: z.array(z.string().uuid()).optional(),
  // `created_at` is optional because not every backend revision has
  // shipped the field yet. Views that depend on it (`recently_added`,
  // `needs_review`) degrade gracefully to stable sort when it is null.
  created_at: isoDateTimeSchema.nullable().optional(),
  completed_at: isoDateTimeSchema.nullable(),
  // Optional link to a goal — present when the task was created from a
  // goal workspace (see `goal_id` in GoalCreateInputBody).
  goal_id: z.string().uuid().nullable().optional(),
  subtasks: z.array(subtaskSchema),
});

export type TaskPriority = z.infer<typeof taskPrioritySchema>;
export type TaskStatus = z.infer<typeof taskStatusSchema>;
export type Task = z.infer<typeof taskSchema>;
export type Subtask = z.infer<typeof subtaskSchema>;

export interface TaskCreateInput {
  title: string;
  description?: string | null;
  task_type: string;
  priority?: TaskPriority;
  deadline?: string | null;
  estimated_minutes?: number | null;
  assigned_to_id?: string | null;
  recurrence_freq?: string;
  recurrence_timezone?: string;
  goal_id?: string | null;
  subtasks?: { title: string; sort_order?: number }[];
}

export interface TaskUpdateInput {
  title?: string | null;
  description?: string | null;
  task_type?: string | null;
  priority?: TaskPriority | null;
  deadline?: string | null;
  estimated_minutes?: number | null;
  assigned_to_id?: string | null;
  recurrence_freq?: string | null;
  recurrence_timezone?: string;
  status?: TaskStatus | null;
  progress_percent?: number | null;
  goal_id?: string | null;
}

/** List every task assigned to the authenticated principal. */
export async function listTasks(signal?: AbortSignal): Promise<Task[]> {
  return apiCall<Task[]>({
    path: "/api/v1/tasks",
    method: "GET",
    schema: z.array(taskSchema),
    signal,
  });
}

/** Fetch a single task by id. */
export async function getTask(id: string, signal?: AbortSignal): Promise<Task> {
  return apiCall<Task>({
    path: `/api/v1/tasks/${id}`,
    method: "GET",
    schema: taskSchema,
    signal,
  });
}

/** Create a new task. */
export async function createTask(input: TaskCreateInput, signal?: AbortSignal): Promise<Task> {
  return apiCall<Task>({
    path: "/api/v1/tasks",
    method: "POST",
    body: input,
    schema: taskSchema,
    signal,
  });
}

/** Update an existing task. */
export async function updateTask(
  id: string,
  input: TaskUpdateInput,
  signal?: AbortSignal,
): Promise<Task> {
  return apiCall<Task>({
    path: `/api/v1/tasks/${id}`,
    method: "PATCH",
    body: input,
    schema: taskSchema,
    signal,
  });
}

/** Delete a task. */
export async function deleteTask(id: string, signal?: AbortSignal): Promise<void> {
  return apiCall<void>({
    path: `/api/v1/tasks/${id}`,
    method: "DELETE",
    // The backend returns 204 No Content; z.void() rejects null, so we
    // accept any (empty) body and cast the result to void at the type level.
    schema: z.any(),
    signal,
  });
}

/** TanStack Query key for the task list. */
export const tasksQueryKey = queryKeys.tasks.list();

/** TanStack Query key for a single task. */
export function taskDetailQueryKey(id: string) {
  return queryKeys.tasks.detail(id);
}
