import { fromNow as calendarFromNow, SEARCH_FIXTURE_NOW } from "@/lib/search/fixtures";
import type { SearchHit } from "@/lib/api/search";

/**
 * Shared test factory for `SearchHit` literals.
 *
 * Shape mirrors the upstream `searchHitSchema` in
 * `lib/api/search.ts` exactly — every field the Zod schema
 * carries, none that it doesn't. `lastUpdated` defaults to an
 * offset from `SEARCH_FIXTURE_NOW` so tests can pin relative
 * dates against the same calendar anchor.
 *
 * Usage:
 *   makeSearchHit({ title: "Review Q3 goals", category: "Tasks" })
 *   makeSearchHit({ id: "y", category: "Journal", lastOffset: -10 })
 */
export function makeSearchHit(
  input: Partial<SearchHit> & { id: string; lastOffset?: number },
): SearchHit {
  const lastOffset = input.lastOffset;
  return {
    id: input.id,
    title: input.title ?? `Hit ${input.id}`,
    subtitle: input.subtitle,
    category: input.category ?? "Tasks",
    icon: input.icon ?? "CheckCircle2",
    status: input.status,
    preview: input.preview ?? `Test preview for ${input.id}.`,
    breadcrumbs: input.breadcrumbs ?? ["Test"],
    lastUpdated: input.lastUpdated ?? (lastOffset !== undefined ? calendarFromNow(lastOffset) : SEARCH_FIXTURE_NOW.toISOString()),
    href: input.href ?? `/test/${input.id}`,
  };
}

/**
 * Convenience helper — set `lastUpdated` as a day-offset from
 * `SEARCH_FIXTURE_NOW`. Negative offset = past; positive = future.
 */
export type WithOffset<T> = T & { lastOffset?: number };
