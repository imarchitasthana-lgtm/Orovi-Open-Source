import { isoDateTimeSchema } from "@/lib/validation/common";
import { z } from "zod";

import { queryKeys } from "@/lib/api/query-keys";

/** Flexible Routines contract — replaces Habit Tracking.
 *  No streaks, weekly targets, recovery-first design. */

export const routineScheduleSchema = z.object({
  target_per_week: z.number().int().min(1).max(7),
  preferred_days: z.array(z.number().int().min(0).max(6)).nullable().optional(),
  energy_level: z.enum(["low", "medium", "high", "any"]).default("any"),
  min_duration_minutes: z.number().int().min(1).max(120).default(2),
});

export const reminderSettingsSchema = z.object({
  enabled: z.boolean().default(false),
  time: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  timezone: z.string().default("UTC"),
  days_before: z.number().int().min(0).max(6).default(0),
  gentle_nudge: z.boolean().default(true),
});

export const routineStatusSchema = z.enum(["active", "paused", "completed", "archived"]);
export const routineCategorySchema = z.enum([
  "health", "learning", "productivity", "creative", "mindfulness", "social", "custom"
]);

export const routineSchema = z.object({
  id: z.string().uuid(),
  profile_id: z.string().uuid(),
  household_id: z.string().uuid(),
  created_by_id: z.string().uuid(),
  title: z.string().min(1).max(120),
  description: z.string().max(500).nullable(),
  category: routineCategorySchema,
  schedule: routineScheduleSchema,
  reminders: reminderSettingsSchema,
  body_doubling_enabled: z.boolean().default(false),
  linked_goal_id: z.string().uuid().nullable(),
  status: routineStatusSchema,
  tags: z.array(z.string()),
  created_at: isoDateTimeSchema,
  updated_at: isoDateTimeSchema,
  /** Computed: this week's progress (not a streak!) */
  this_week_progress: z.object({
    week_start: z.string(),
    week_end: z.string(),
    target: z.number().int(),
    completed: z.number().int(),
    is_on_track: z.boolean(),
  }).nullable().optional(),
  last_7_days_completions: z.number().int().default(0),
});

export type RoutineSchedule = z.infer<typeof routineScheduleSchema>;
export type ReminderSettings = z.infer<typeof reminderSettingsSchema>;
export type RoutineStatus = z.infer<typeof routineStatusSchema>;
export type RoutineCategory = z.infer<typeof routineCategorySchema>;
export type Routine = z.infer<typeof routineSchema>;

export interface RoutineCreateInput {
  title: string;
  description?: string | null;
  category?: RoutineCategory;
  schedule: RoutineSchedule;
  reminders?: ReminderSettings;
  body_doubling_enabled?: boolean;
  linked_goal_id?: string | null;
  tags?: ReadonlyArray<string>;
}

export interface RoutineUpdateInput {
  title?: string;
  description?: string | null;
  category?: RoutineCategory;
  schedule?: RoutineSchedule;
  reminders?: ReminderSettings;
  body_doubling_enabled?: boolean;
  linked_goal_id?: string | null;
  status?: RoutineStatus;
  tags?: ReadonlyArray<string>;
}

export interface RoutineCompletionCreateInput {
  duration_minutes: number;
  energy_level: "low" | "medium" | "high";
  mood?: number | null;
  note?: string | null;
  body_doubled?: boolean;
  completed_at?: string | null;
}

export interface RoutineCompletionResponse {
  id: string;
  routine_id: string;
  profile_id: string;
  completion_date: string;
  completed_at: string;
  duration_minutes: number;
  energy_level: string;
  mood: number | null;
  note: string | null;
  body_doubled: boolean;
}

export interface WeeklyProgress {
  week_start: string;
  week_end: string;
  target: number;
  completed: number;
  completions: RoutineCompletionResponse[];
  is_on_track: boolean;
}

export interface RoutineSuggestion {
  routine_id: string;
  title: string;
  category: string;
  energy_level: string;
  min_duration_minutes: number;
  reason: string;
  body_doubling_available: boolean;
}

export interface DailyPlanRoutineSuggestions {
  date: string;
  suggestions: RoutineSuggestion[];
  total_active_routines: number;
  routines_behind_target: number;
}

// Routine persistence will be implemented. Never seed activity or report fake writes.
export async function listRoutines(_signal?: AbortSignal): Promise<Routine[]> {
  return [];
}
export async function getRoutine(_id: string, _signal?: AbortSignal): Promise<Routine | null> {
  return null;
}
export async function createRoutine(_input: RoutineCreateInput, _signal?: AbortSignal): Promise<Routine> {
  throw new Error("Flexible Routines API not yet wired to backend.");
}
export async function updateRoutine(
  _id: string,
  _input: RoutineUpdateInput,
  _signal?: AbortSignal,
): Promise<Routine> {
  throw new Error("Flexible Routines API not yet wired to backend.");
}
export async function archiveRoutine(_id: string, _signal?: AbortSignal): Promise<void> {
  throw new Error("Flexible Routines API not yet wired to backend.");
}
export async function completeRoutine(_id: string, _input: RoutineCompletionCreateInput, _signal?: AbortSignal): Promise<RoutineCompletionResponse> {
  throw new Error("Flexible Routines API not yet wired to backend.");
}
export async function getCompletions(_id: string, _weeksBack?: number, _signal?: AbortSignal): Promise<RoutineCompletionResponse[]> {
  return [];
}
export async function getWeeklyProgress(_id: string, _weekStart?: string, _signal?: AbortSignal): Promise<WeeklyProgress | null> {
  return null;
}
export async function getDailySuggestions(_date?: string, _energy?: "low" | "medium" | "high", _signal?: AbortSignal): Promise<DailyPlanRoutineSuggestions> {
  return { date: new Date().toISOString().slice(0, 10), suggestions: [], total_active_routines: 0, routines_behind_target: 0 };
}

export const routinesQueryKey = queryKeys.routines.list();
export function routineDetailQueryKey(id: string) {
  return queryKeys.routines.detail(id);
}
