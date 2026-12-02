import { isoDateTimeSchema } from "@/lib/validation/common";
import { z } from "zod";

import { apiCall } from "./client";

/**
 * Aroha — AI Memory API.
 *
 * The hub already persists long-term memories (`ai_memory` table,
 * `/api/v1/ai/memory` endpoints, archive-not-delete semantics). This
 * module is the web-side client for them, plus the adapter to the
 * richer `Memory` shape the Memory Center components render.
 */

// ---------------------------------------------------------------------------
// Hub wire shape
// ---------------------------------------------------------------------------

export const hubMemorySchema = z.object({
  id: z.string().uuid(),
  profile_id: z.string().uuid(),
  category: z.string(),
  key: z.string(),
  value: z.union([z.record(z.string(), z.unknown()), z.object({ text: z.string() })]),
  importance: z.number().int().min(1).max(10),
  is_archived: z.boolean(),
  last_accessed_at: isoDateTimeSchema.nullable(),
  created_at: isoDateTimeSchema.nullable(),
});
export type HubMemory = z.infer<typeof hubMemorySchema>;

export interface MemoryCreateInput {
  category: string;
  key: string;
  value: Record<string, unknown> | string;
  importance?: number;
}

/** List the caller's active memories. */
export async function listHubMemories(
  options: { include_archived?: boolean; limit?: number; signal?: AbortSignal } = {},
): Promise<HubMemory[]> {
  return apiCall<HubMemory[]>({
    path: "/api/v1/ai/memory",
    query: {
      include_archived: options.include_archived === true ? true : undefined,
      limit: options.limit,
    },
    schema: z.array(hubMemorySchema),
    signal: options.signal,
  });
}

/** Store one memory. */
export async function createHubMemory(
  input: MemoryCreateInput,
  signal?: AbortSignal,
): Promise<HubMemory> {
  return apiCall<HubMemory>({
    path: "/api/v1/ai/memory",
    method: "POST",
    body: {
      category: input.category,
      key: input.key,
      value: input.value,
      importance: input.importance ?? 5,
    },
    schema: hubMemorySchema,
    signal,
  });
}

/** Archive one memory (soft archive — the hub never hard-deletes). */
export async function archiveHubMemory(id: string, signal?: AbortSignal): Promise<HubMemory> {
  return apiCall<HubMemory>({
    path: `/api/v1/ai/memory/${id}/archive`,
    method: "POST",
    schema: hubMemorySchema,
    signal,
  });
}

// ---------------------------------------------------------------------------
// Adapter — hub row → Memory Center `Memory` shape
// ---------------------------------------------------------------------------

export interface Memory {
  id: string;
  title: string;
  description: string;
  source: "conversation" | "journal" | "reading" | "task" | "goal" | "manual" | "imported";
  created_at: string;
  last_used_at: string | null;
  /** 0..1 normalized from the hub's 1..10 importance. */
  importance: number;
  reason: string | null;
  tags: string[];
  archived: boolean;
}

function titleFromKey(key: string): string {
  const text = key.trim();
  if (!text) return "Untitled memory";
  // Sentence-case the first letter; keys are short phrases.
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function hubMemoryToMemory(row: HubMemory): Memory {
  const rawValue: unknown = row.value ?? {};
  const value = (typeof rawValue === "object" && rawValue !== null ? rawValue : {}) as Record<
    string,
    unknown
  >;
  const text = typeof value.text === "string" ? value.text : "";
  const title = typeof value.title === "string" && value.title ? value.title : titleFromKey(row.key);
  const tags = Array.isArray(value.tags)
    ? value.tags.filter((t): t is string => typeof t === "string")
    : [];
  const source = typeof value.source === "string" ? value.source : "conversation";
  return {
    id: row.id,
    title,
    description: text,
    source: (["conversation", "journal", "reading", "task", "goal", "manual", "imported"] as const).includes(
      source as Memory["source"],
    )
      ? (source as Memory["source"])
      : "conversation",
    created_at: row.created_at ?? new Date().toISOString(),
    last_used_at: row.last_accessed_at,
    importance: Math.max(0, Math.min(1, row.importance / 10)),
    reason: null,
    tags,
    archived: row.is_archived,
  };
}
