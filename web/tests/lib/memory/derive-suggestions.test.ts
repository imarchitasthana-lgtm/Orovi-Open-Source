import { describe, expect, it } from "vitest";

import { derivePendingSuggestions, type MemorySuggestion } from "@/lib/memory";

function makeSuggestion(
  id: string,
  status: MemorySuggestion["status"],
  importance: number,
  createdAt: string,
): MemorySuggestion {
  return {
    id,
    proposed_fact: `Fact for ${id}`,
    suggested_category: "routine",
    proposed_title: `Title for ${id}`,
    proposed_body: "Body.",
    suggested_importance: importance,
    suggested_source_kind: "journal",
    source_excerpt: "excerpt",
    supporting_memory_ids: [],
    created_at: createdAt,
    status,
  };
}

describe("derivePendingSuggestions", () => {
  it("filters out non-pending suggestions", () => {
    const queue: MemorySuggestion[] = [
      makeSuggestion("a", "pending", 0.9, "2026-08-01T00:00:00Z"),
      makeSuggestion("b", "approved", 0.95, "2026-08-02T00:00:00Z"),
      makeSuggestion("c", "rejected", 0.85, "2026-08-03T00:00:00Z"),
    ];
    const result = derivePendingSuggestions(queue);
    expect(result.map((s) => s.id)).toEqual(["a"]);
  });

  it("orders by importance descending", () => {
    const queue: MemorySuggestion[] = [
      makeSuggestion("a", "pending", 0.5, "2026-08-01T00:00:00Z"),
      makeSuggestion("b", "pending", 0.95, "2026-08-02T00:00:00Z"),
      makeSuggestion("c", "pending", 0.75, "2026-08-03T00:00:00Z"),
    ];
    const result = derivePendingSuggestions(queue);
    expect(result.map((s) => s.id)).toEqual(["b", "c", "a"]);
  });

  it("breaks ties by created_at desc (newer first)", () => {
    const queue: MemorySuggestion[] = [
      makeSuggestion("a", "pending", 0.5, "2026-08-01T00:00:00Z"),
      makeSuggestion("b", "pending", 0.5, "2026-08-03T00:00:00Z"),
      makeSuggestion("c", "pending", 0.5, "2026-08-02T00:00:00Z"),
    ];
    const result = derivePendingSuggestions(queue);
    expect(result.map((s) => s.id)).toEqual(["b", "c", "a"]);
  });

  it("caps the result to MAX_SUGGESTIONS (6)", () => {
    const queue: MemorySuggestion[] = Array.from({ length: 12 }, (_, i) =>
      makeSuggestion(`s-${i}`, "pending", 0.9, `2026-08-${String(i + 1).padStart(2, "0")}T00:00:00Z`),
    );
    const result = derivePendingSuggestions(queue);
    expect(result).toHaveLength(6);
  });

  it("returns an empty array when no suggestions are pending", () => {
    const queue: MemorySuggestion[] = [
      makeSuggestion("a", "approved", 0.9, "2026-08-01T00:00:00Z"),
      makeSuggestion("b", "rejected", 0.9, "2026-08-02T00:00:00Z"),
    ];
    expect(derivePendingSuggestions(queue)).toEqual([]);
  });

  it("returns an empty array when input is empty", () => {
    expect(derivePendingSuggestions([])).toEqual([]);
  });
});
