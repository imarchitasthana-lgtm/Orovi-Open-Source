import { MEMORY_FIXTURE_NOW } from "@/lib/memory/fixtures";
import type { Memory, MemorySource } from "@/lib/memory";
import type { AIMemory } from "@/lib/api/privacy";

/**
 * Shared test factory for `Memory` literals.
 *
 * The shape mirrors the upstream `AIMemory` from
 * `lib/api/privacy.ts` exactly — no fields the upstream
 * schema doesn't carry. `created_at` / `last_used_at` default
 * to offsets from `MEMORY_FIXTURE_NOW` so tests can pin
 * relative dates against the same calendar anchor.
 *
 * Usage:
 *   makeMemory({ id: "x", importance: 0.95 })
 *   makeMemory({ id: "y", source: "task", tags: ["x"] })
 */
export function makeMemory(input: Partial<AIMemory> & { id: string }): Memory {
  return {
    id: input.id,
    title: input.title ?? `Memory ${input.id}`,
    description: input.description ?? "Test memory description.",
    source: input.source ?? "manual",
    created_at: input.created_at ?? MEMORY_FIXTURE_NOW.toISOString(),
    last_used_at: input.last_used_at ?? MEMORY_FIXTURE_NOW.toISOString(),
    importance: input.importance ?? 0.5,
    reason: input.reason ?? "Test reason.",
    tags: input.tags ?? [],
    archived: input.archived ?? false,
  };
}

/**
 * Common sources used across the tests, in display order. Useful
 * for asserting source-diversity rules without rebuilding.
 */
export const COMMON_SOURCES: MemorySource[] = [
  "conversation",
  "journal",
  "reading",
  "task",
  "goal",
  "manual",
  "imported",
];
