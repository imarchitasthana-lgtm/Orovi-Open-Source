import { z } from "zod";

import { isoDateTimeSchema } from "@/lib/validation/common";

import { apiCall } from "./client";

/**
 * Orovi — Hermes agent domain types and API.
 *
 * Mirrors the hub's `AgentRunOut` / `AgentStepOut` / `AgentCapabilitiesOut`
 * Pydantic DTOs. A *run* is one instruction the user delegated: the goal
 * they typed, the plan Hermes produced, and the step timeline it executed.
 */

export const agentAutonomySchema = z.enum(["manual", "auto"]);
export type AgentAutonomy = z.infer<typeof agentAutonomySchema>;

export const agentStepSchema = z.object({
  id: z.string().uuid(),
  step_index: z.number(),
  title: z.string(),
  rationale: z.string().nullable(),
  tool: z.string().nullable(),
  status: z.string(),
  summary: z.string().nullable().optional(),
  error: z.string().nullable().optional(),
  started_at: isoDateTimeSchema.nullable().optional(),
  finished_at: isoDateTimeSchema.nullable().optional(),
});
export type AgentStep = z.infer<typeof agentStepSchema>;

export const agentRunSchema = z.object({
  id: z.string().uuid(),
  profile_id: z.string().uuid(),
  title: z.string(),
  goal: z.string(),
  status: z.string(),
  autonomy: z.string(),
  plan_summary: z.string().nullable(),
  result_summary: z.string().nullable(),
  model: z.string().nullable(),
  error: z.string().nullable(),
  created_at: isoDateTimeSchema.nullable().optional(),
  updated_at: isoDateTimeSchema.nullable().optional(),
  steps: z.array(agentStepSchema),
});
export type AgentRun = z.infer<typeof agentRunSchema>;

export const agentRunSummarySchema = agentRunSchema.omit({ profile_id: true, steps: true });
export type AgentRunSummary = z.infer<typeof agentRunSummarySchema>;

export const agentToolSchema = z.object({
  name: z.string(),
  description: z.string(),
  mutating: z.boolean(),
});

export const agentCapabilitiesSchema = z.object({
  tools: z.array(agentToolSchema),
  model: z.string().nullable().optional(),
  max_steps: z.number(),
});
export type AgentCapabilities = z.infer<typeof agentCapabilitiesSchema>;

export interface AgentRunCreateInput {
  goal: string;
  title?: string | null;
  autonomy?: AgentAutonomy;
  context_note?: string | null;
}

/** List the caller's Hermes runs, newest first. */
export async function listAgentRuns(signal?: AbortSignal): Promise<AgentRunSummary[]> {
  return apiCall<AgentRunSummary[]>({
    path: "/api/v1/agent/runs",
    method: "GET",
    schema: z.array(agentRunSummarySchema),
    signal,
  });
}

/** Fetch a single run with its full step timeline. */
export async function getAgentRun(id: string, signal?: AbortSignal): Promise<AgentRun> {
  return apiCall<AgentRun>({
    path: `/api/v1/agent/runs/${id}`,
    method: "GET",
    schema: agentRunSchema,
    signal,
  });
}

/** Delegate an outcome to Hermes. */
export async function createAgentRun(input: AgentRunCreateInput): Promise<AgentRun> {
  return apiCall<AgentRun>({
    path: "/api/v1/agent/runs",
    method: "POST",
    body: {
      goal: input.goal,
      title: input.title ?? null,
      autonomy: input.autonomy ?? "manual",
      context_note: input.context_note ?? null,
    },
    schema: agentRunSchema,
  });
}

/** Approve a planned run and let Hermes execute it. */
export async function approveAgentRun(id: string): Promise<AgentRun> {
  return apiCall<AgentRun>({
    path: `/api/v1/agent/runs/${id}/approve`,
    method: "POST",
    schema: agentRunSchema,
  });
}

/** Stop a run before it finishes. */
export async function cancelAgentRun(id: string): Promise<AgentRun> {
  return apiCall<AgentRun>({
    path: `/api/v1/agent/runs/${id}/cancel`,
    method: "POST",
    schema: agentRunSchema,
  });
}

/** What Hermes is allowed to do on this hub. */
export async function getAgentCapabilities(signal?: AbortSignal): Promise<AgentCapabilities> {
  return apiCall<AgentCapabilities>({
    path: "/api/v1/agent/capabilities",
    method: "GET",
    schema: agentCapabilitiesSchema,
    signal,
  });
}
