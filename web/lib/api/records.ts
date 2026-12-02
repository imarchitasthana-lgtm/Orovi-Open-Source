import { z } from "zod";
import { apiCall } from "./client";

export type RecordKind = "projects" | "notes" | "collections" | "automations" | "reading_content";
export type EvidenceKind = "task_completion" | "metric" | "artifact" | "reflection" | "milestone" | "habit_streak";

const evidenceSchema = z.object({
  id: z.string().uuid(),
  evidence_kind: z.enum(["task_completion", "metric", "artifact", "reflection", "milestone", "habit_streak"]),
  title: z.string(),
  description: z.string().nullable(),
  goal_id: z.string().uuid().nullable(),
  task_id: z.string().uuid().nullable(),
  captured_at: z.string(),
  // Flexible fields
  metric_value: z.number().nullable().optional(),
  metric_unit: z.string().nullable().optional(),
  artifact_url: z.string().nullable().optional(),
  artifact_type: z.string().nullable().optional(),
  reflection_text: z.string().nullable().optional(),
  task_title: z.string().optional(),
  task_type: z.string().optional(),
  priority: z.string().optional(),
  estimated_minutes: z.number().optional(),
});

export type Evidence = z.infer<typeof evidenceSchema>;

const goalEvidenceSchema = z.object({
  goal_id: z.string().uuid(),
  goal_title: z.string(),
  goal_progress_percent: z.number(),
  evidence: z.array(evidenceSchema),
  summary: z.object({
    total_evidence_count: z.number(),
    task_completions: z.number(),
    metrics_recorded: z.number(),
    artifacts_linked: z.number(),
    reflections: z.number(),
    milestones_completed: z.number(),
  }),
  progress_text: z.string(),
});

export type GoalEvidence = z.infer<typeof goalEvidenceSchema>;

const evidenceSummarySchema = z.object({
  period: z.enum(["week", "month", "quarter"]),
  total_evidence_count: z.number(),
  by_kind: z.record(z.string(), z.number()),
  by_goal: z.record(z.string(), z.object({
    count: z.number(),
    kinds: z.array(z.string()),
    task_completions: z.number(),
  })),
  recent_evidence: z.array(evidenceSchema),
});

export type EvidenceSummary = z.infer<typeof evidenceSummarySchema>;

const extractResultSchema = z.object({
  extracted_count: z.number(),
  evidence: z.array(evidenceSchema),
});

export type ExtractResult = z.infer<typeof extractResultSchema>;

export function listRecords<T>(kind: RecordKind, schema: z.ZodType<T>, signal?: AbortSignal): Promise<T[]> {
  return apiCall({ path: `/api/v1/records/${kind}`, schema: z.array(schema), signal });
}
export function createRecord<T>(kind: RecordKind, payload: unknown, schema: z.ZodType<T>): Promise<T> {
  return apiCall({ path: `/api/v1/records/${kind}`, method: "POST", body: { payload }, schema });
}
export function updateRecord<T>(kind: RecordKind, id: string, payload: unknown, schema: z.ZodType<T>, revision?: number): Promise<T> {
  return apiCall({ path: `/api/v1/records/${kind}/${id}`, method: "PATCH", body: { payload, revision }, schema });
}
export async function deleteRecord(kind: RecordKind, id: string): Promise<void> {
  await apiCall({ path: `/api/v1/records/${kind}/${id}`, method: "DELETE", schema: z.object({ deleted: z.boolean() }) });
}

// Evidence endpoints
export function createEvidence(input: {
  evidence_kind: EvidenceKind;
  title: string;
  description?: string;
  goal_id?: string;
  task_id?: string;
  metric_value?: number;
  metric_unit?: string;
  artifact_url?: string;
  artifact_type?: string;
  reflection_text?: string;
}): Promise<Evidence> {
  return apiCall({ path: "/api/v1/records/evidence", method: "POST", body: input, schema: evidenceSchema });
}

export function autoCreateEvidence(input: { task_id: string; goal_id?: string }): Promise<Evidence> {
  return apiCall({ path: "/api/v1/records/evidence/auto", method: "POST", body: input, schema: evidenceSchema });
}

export function getGoalEvidence(goalId: string, signal?: AbortSignal): Promise<GoalEvidence> {
  return apiCall({ path: `/api/v1/goals/${goalId}/evidence`, schema: goalEvidenceSchema, signal });
}

export function getEvidenceSummary(period: "week" | "month" | "quarter" = "week", signal?: AbortSignal): Promise<EvidenceSummary> {
  return apiCall({ path: "/api/v1/records/summary", query: { period }, schema: evidenceSummarySchema, signal });
}

export function extractEvidenceFromJournal(journalEntryId: string, goalId?: string): Promise<ExtractResult> {
  return apiCall({
    path: "/api/v1/records/evidence/extract-from-journal",
    method: "POST",
    body: { journal_entry_id: journalEntryId, goal_id: goalId },
    schema: extractResultSchema
  });
}
