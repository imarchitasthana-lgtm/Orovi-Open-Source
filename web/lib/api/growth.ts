import { z } from "zod";
import { apiCall } from "./client";

const outcomeSchema = z.object({
  id: z.string(),
  goal_id: z.string(),
  title: z.string(),
  task_ids: z.array(z.string()),
  completed: z.boolean(),
});
const planSchema = z.object({
  id: z.string(),
  revision: z.number(),
  week_start: z.string(),
  outcomes: z.array(outcomeSchema),
  daily_capacity_minutes: z.number(),
  worked: z.string(),
  slipped: z.string(),
  changed: z.string(),
  next: z.string(),
  reviewed: z.boolean(),
});
const identitySchema = z.object({
  id: z.string(),
  revision: z.number(),
  becoming: z.string(),
  constraints: z.string(),
  timezone: z.string(),
  ai_context_enabled: z.boolean().default(true),
});
const prioritySchema = z.object({
  id: z.string(),
  title: z.string(),
  goal_id: z.string().nullable(),
  goal_title: z.string().nullable(),
  estimated_minutes: z.number().nullable(),
  reason: z.string(),
});
export const growthSchema = z.object({
  date: z.string(),
  week_start: z.string(),
  timezone: z.string(),
  identity: identitySchema.nullable(),
  plan: planSchema.nullable(),
  areas: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      goal_ids: z.array(z.string()),
      active_goals: z.number(),
    }),
  ),
  goals: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      area: z.string(),
      custom_area_label: z.string().nullable(),
      status: z.string(),
      progress_percent: z.number(),
      importance: z.number(),
      milestones: z.array(z.object({ id: z.string(), title: z.string(), status: z.string() })),
    }),
  ),
  tasks: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      goal_id: z.string().nullable(),
      status: z.string(),
    }),
  ),
  priorities: z.array(prioritySchema),
  postponed: z.array(prioritySchema),
  overdue: z.number(),
  neglected: z.array(z.object({ id: z.string(), title: z.string() })),
  warnings: z.array(z.string()),
  estimated_minutes: z.number(),
  recommendation: z.string(),
  trends: z.array(
    z.object({
      week_start: z.string(),
      actions: z.number(),
      outcomes: z.number(),
      evidence: z.number(),
    }),
  ),
  evidence: z.array(
    z.object({
      id: z.string(),
      goal_id: z.string(),
      note: z.string(),
      metric: z.string(),
      value: z.number().nullable(),
      unit: z.string(),
      created_at: z.string(),
    }),
  ),
  context_sources: z.array(z.object({ kind: z.string(), status: z.string() })),
});
export type GrowthSnapshot = z.infer<typeof growthSchema>;
export type GrowthPlan = z.infer<typeof planSchema>;
export type GrowthOutcome = z.infer<typeof outcomeSchema>;
export function localDate(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
export function getGrowth(date: string, timezone: string, signal?: AbortSignal) {
  return apiCall({
    path: "/api/v1/growth",
    query: { date, timezone },
    schema: growthSchema,
    signal,
  });
}
export function saveGrowthIdentity(input: {
  becoming: string;
  constraints: string;
  timezone: string;
  ai_context_enabled: boolean;
  revision?: number;
}) {
  return apiCall({
    path: "/api/v1/growth/identity",
    method: "PUT",
    body: input,
    schema: identitySchema,
  });
}
export function saveGrowthPlan(
  week: string,
  input: Omit<GrowthPlan, "id" | "week_start" | "revision"> & { revision?: number },
) {
  return apiCall({
    path: `/api/v1/growth/weeks/${week}`,
    method: "PUT",
    body: input,
    schema: planSchema,
  });
}
export function saveGrowthEvidence(input: {
  goal_id: string;
  note: string;
  metric: string;
  value: number | null;
  unit: string;
}) {
  return apiCall({
    path: "/api/v1/growth/evidence",
    method: "POST",
    body: input,
    schema: z.object({ id: z.string() }),
  });
}
export function recordGrowthEvent(
  event:
    | "active_day"
    | "recommendation_seen"
    | "recommendation_useful"
    | "recommendation_not_useful"
    | "context_ai_opened",
  date: string,
  priority_ids: string[] = [],
) {
  return apiCall({
    path: "/api/v1/growth/events",
    method: "PUT",
    body: { event, date, priority_ids },
    schema: z.object({ id: z.string() }),
  });
}
