import type { Memory, MemorySearchHit } from "./types";

/**
 * Orovi — memory search.
 *
 * Pure, deterministic. Field-weighted keyword scoring against the
 * four searchable fields. Each matched field contributes to the
 * score independently; sub-string hit count is normalized by
 * field weight into a 0–1 number. The dashboard search bar calls
 * this once per keystroke.
 *
 * Calibration anchors (matched by tests):
 *   title weight         = 0.45
 *   description weight   = 0.30
 *   tags weight (each)   = 0.15 / max(1, tagCount)
 *   reason weight        = 0.10
 *   minimum score        = 0.05 — anything below is filtered out.
 *   sort                 — score desc then last_used_at desc.
 */

const W_TITLE = 0.45;
const W_DESCRIPTION = 0.30;
const W_TAGS = 0.15;
const W_REASON = 0.10;
const MIN_SCORE = 0.05;
const SNIPPET_CONTEXT_CHARS = 24;

export function deriveMemorySearch(
  memories: Memory[],
  query: string,
): MemorySearchHit[] {
  const q = query.trim().toLowerCase();
  if (q.length === 0) return [];
  const hits: MemorySearchHit[] = [];
  for (const memory of memories) {
    if (memory.archived) continue;
    const matched: MemorySearchHit["matched_fields"] = [];
    let score = 0;

    const title = memory.title.toLowerCase();
    if (title.includes(q)) {
      score += W_TITLE * countOccurrences(title, q);
      matched.push("title");
    }
    const description = memory.description.toLowerCase();
    if (description.includes(q)) {
      score += W_DESCRIPTION * countOccurrences(description, q);
      matched.push("description");
    }
    for (const tag of memory.tags) {
      if (tag.toLowerCase().includes(q)) {
        score += W_TAGS * countOccurrences(tag.toLowerCase(), q) / Math.max(1, memory.tags.length);
        matched.push("tags");
        break;
      }
    }
    const reason = (memory.reason ?? "").toLowerCase();
    if (reason.includes(q)) {
      score += W_REASON * countOccurrences(reason, q);
      matched.push("reason");
    }

    const normalized = Math.min(1, score);
    if (normalized >= MIN_SCORE && matched.length > 0) {
      hits.push({
        memory_id: memory.id,
        score: Math.round(normalized * 100) / 100,
        matched_fields: matched,
        snippet: buildSnippet(memory, q),
      });
    }
  }
  return hits.sort((a, b) => {
    if (a.score !== b.score) return b.score - a.score;
    const aMem = memories.find((m) => m.id === a.memory_id);
    const bMem = memories.find((m) => m.id === b.memory_id);
    const aMs = aMem?.last_used_at ? new Date(aMem.last_used_at).getTime() : 0;
    const bMs = bMem?.last_used_at ? new Date(bMem.last_used_at).getTime() : 0;
    return bMs - aMs;
  });
}

function countOccurrences(haystack: string, needle: string): number {
  if (!needle) return 0;
  let count = 0;
  let idx = 0;
  while ((idx = haystack.indexOf(needle, idx)) !== -1) {
    count += 1;
    idx += needle.length;
  }
  return Math.min(count, 3); // cap to avoid one field dominating
}

function buildSnippet(memory: Memory, q: string): string {
  // Prefer the first text field where `q` matches.
  const sources = [
    memory.title,
    memory.description,
    memory.tags.join(" "),
    memory.reason ?? "",
  ];
  for (const src of sources) {
    const idx = src.toLowerCase().indexOf(q);
    if (idx === -1) continue;
    const start = Math.max(0, idx - SNIPPET_CONTEXT_CHARS);
    const end = Math.min(src.length, idx + q.length + SNIPPET_CONTEXT_CHARS);
    const prefix = start > 0 ? "…" : "";
    const suffix = end < src.length ? "…" : "";
    return `${prefix}${src.slice(start, end)}${suffix}`;
  }
  return memory.description.slice(0, 60);
}

export const __testables = {
  deriveMemorySearch,
  W_TITLE,
  W_DESCRIPTION,
  W_TAGS,
  W_REASON,
  MIN_SCORE,
};
