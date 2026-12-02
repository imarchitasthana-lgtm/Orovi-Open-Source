import { z } from "zod";

import { apiCall } from "./client";

/**
 * Orovi — AI settings domain types and API.
 *
 * Mirrors the backend `AISettingsOut` / `AISettingsUpdateIn` Pydantic
 * DTOs behind `/api/v1/ai/settings`. The per-profile settings row is
 * created on first edit; until then the hub returns its defaults, so
 * the GET path always resolves a complete snapshot.
 */
export const aiSettingsSchema = z.object({
  profile_id: z.string().uuid(),
  active_model: z.string(),
  fallback_models: z.array(z.string()),
  temperature: z.number(),
  max_tokens: z.number(),
  proactive_enabled: z.boolean(),
  morning_plan_time: z.string().nullable(),
  cloud_ai_enabled: z.boolean(),
  cloud_ai_default_model: z.string().nullable(),
});

export type AISettings = z.infer<typeof aiSettingsSchema>;

export const aiSettingsUpdateSchema = z.object({
  active_model: z.string().min(1).max(200).optional(),
  fallback_models: z.array(z.string()).optional(),
  temperature: z.number().min(0).max(2).optional(),
  max_tokens: z.number().min(64).max(32768).optional(),
  proactive_enabled: z.boolean().optional(),
});

export type AISettingsUpdate = z.infer<typeof aiSettingsUpdateSchema>;

/** Read the caller's AI settings (defaults if none persisted yet). */
export async function getAiSettings(signal?: AbortSignal): Promise<AISettings> {
  return apiCall<AISettings>({
    path: "/api/v1/ai/settings",
    method: "GET",
    schema: aiSettingsSchema,
    signal,
  });
}

/** Patch the caller's AI settings; only provided fields are updated. */
export async function updateAiSettings(patch: AISettingsUpdate): Promise<AISettings> {
  return apiCall<AISettings>({
    path: "/api/v1/ai/settings",
    method: "PATCH",
    body: patch,
    schema: aiSettingsSchema,
  });
}