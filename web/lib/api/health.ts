import { z } from "zod";

import { apiCall } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";

/**
 * Orovi — health and AI health API.
 *
 * The root `/health` shape is intentionally permissive because the
 * backend health payload may grow as new subsystems are added. We only
 * validate the fields the dashboard currently cares about.
 */

export const healthSchema = z.object({
  status: z.string(),
  database: z.string().optional(),
  sync: z.record(z.string(), z.unknown()).optional(),
});

export type Health = z.infer<typeof healthSchema>;

export const aiHealthSchema = z.object({
  reachable: z.boolean().nullable(),
  model: z.string().optional(),
});

export type AiHealth = z.infer<typeof aiHealthSchema>;

/** GET /health — hub liveness and subsystem status. */
export async function getHealth(signal?: AbortSignal): Promise<Health> {
  return apiCall<Health>({
    path: "/health",
    method: "GET",
    schema: healthSchema,
    signal,
  });
}

/** GET /api/v1/ai/health — cached AI provider health. */
export async function getAiHealth(signal?: AbortSignal): Promise<AiHealth> {
  return apiCall<AiHealth>({
    path: "/api/v1/ai/health",
    method: "GET",
    schema: aiHealthSchema,
    signal,
  });
}

export const healthQueryKey = queryKeys.health.hub();
export const aiHealthQueryKey = queryKeys.health.ai();
