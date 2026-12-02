import { z } from "zod";
import { apiCall } from "./client";
const blockSchema = z.object({ task_id: z.string(), title: z.string(), start_at: z.string(), end_at: z.string(), reason: z.string() });
export const planSchema = z.object({ id: z.string().uuid(), state: z.enum(["proposed", "applying", "accepted", "undone", "failed"]),
  input_revision: z.string(), blocks: z.array(blockSchema),
  unscheduled: z.array(z.object({ task_id: z.string(), title: z.string(), reason: z.string() })),
  settings: z.object({ date: z.string(), timezone: z.string(), start: z.string(), end: z.string() }).passthrough(),
  free_time: z.unknown().optional(),
  conflicts: z.unknown().optional(),
  calendar_blocks: z.unknown().optional(),
  quick_mode: z.boolean().optional(),
  preset_suggestions: z.unknown().optional(),
  estimated_generation_time_ms: z.number().optional() });
export type DayPlan = z.infer<typeof planSchema>;

// Quick plan schemas
const presetSuggestionSchema = z.object({
  preset: z.string(),
  label: z.string(),
  start: z.string(),
  end: z.string(),
  energy: z.string(),
  suggested_task_ids: z.array(z.string()),
  reason: z.string(),
});

export const quickPlanSchema = planSchema.extend({
  quick_mode: z.boolean().default(true),
  preset_suggestions: z.array(presetSuggestionSchema),
});

export const todayQuickSchema = z.object({
  date: z.string(),
  timezone: z.string(),
  has_plan: z.boolean(),
  plan_id: z.string().nullable(),
  blocks: z.array(z.object({
    id: z.string(),
    title: z.string(),
    start_at: z.string(),
    end_at: z.string(),
    task_id: z.string().nullable(),
    is_flexible: z.boolean(),
  })),
  free_slots: z.array(z.object({
    start_at: z.string(),
    end_at: z.string(),
    duration_minutes: z.number(),
  })),
  pending_task_count: z.number(),
  preset_suggestions: z.array(presetSuggestionSchema),
});

export type QuickPlan = z.infer<typeof quickPlanSchema>;
export type TodayQuick = z.infer<typeof todayQuickSchema>;

export function proposeDay(input: { date: string; timezone: string; start: string; end: string; breaks?: {start: string; end: string}[] }): Promise<DayPlan> {
  return apiCall({ path: "/api/v1/planner/proposals", method: "POST", body: input, schema: planSchema });
}

export function quickPlan(input: { date: string; timezone: string; start?: string; end?: string; preferred_energy?: string }): Promise<QuickPlan> {
  return apiCall({ path: "/api/v1/planner/quick-plan", method: "POST", body: input, schema: quickPlanSchema });
}

export function acceptDay(id: string): Promise<DayPlan> {
  return apiCall({ path: `/api/v1/planner/proposals/${id}/accept`, method: "POST", schema: planSchema });
}

export function undoDay(id: string): Promise<DayPlan> {
  return apiCall({ path: `/api/v1/planner/plans/${id}/undo`, method: "POST", schema: planSchema });
}

export function listPlans(): Promise<DayPlan[]> {
  return apiCall({ path: "/api/v1/planner/plans", schema: z.array(planSchema) });
}

export function getTodayQuick(date: string, timezone: string): Promise<TodayQuick> {
  return apiCall({ path: "/api/v1/planner/today", query: { date, timezone, mode: "quick" }, schema: todayQuickSchema });
}
