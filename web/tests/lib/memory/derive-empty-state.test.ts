import { describe, expect, it } from "vitest";

import { deriveMemoryEmptyState } from "@/lib/memory";

import { makeMemory } from "./_factories";

function makeSuggestion(id: string) {
  return {
    id,
    proposed_fact: `Fact ${id}`,
    suggested_category: "routine" as const,
    proposed_title: `Title ${id}`,
    proposed_body: "body",
    suggested_importance: 0.5,
    suggested_source_kind: "journal" as const,
    source_excerpt: "excerpt",
    supporting_memory_ids: [],
    created_at: "2026-08-01T00:00:00Z",
    status: "pending" as const,
  };
}

describe("deriveMemoryEmptyState", () => {
  it("returns blank when there are no memories and no suggestions", () => {
    const result = deriveMemoryEmptyState({ memories: [], suggestions: [] });
    expect(result.kind).toBe("blank");
    expect(result.headline).toContain("Orovi is just getting to know you");
    expect(result.cta_href).toBe("/memory/personality");
  });

  it("returns just_meeting when memories are 0 but pending suggestions exist", () => {
    const result = deriveMemoryEmptyState({ memories: [], suggestions: [makeSuggestion("s1")] });
    expect(result.kind).toBe("just_meeting");
    expect(result.cta_href).toBe("/memory/suggestions");
  });

  it("returns ready_to_suggest when 1-3 memories exist but no pending suggestions", () => {
    const result = deriveMemoryEmptyState({
      memories: [makeMemory({ id: "a" }), makeMemory({ id: "b" }), makeMemory({ id: "c" })],
      suggestions: [],
    });
    expect(result.kind).toBe("ready_to_suggest");
    expect(result.cta_href).toBe("/memory");
  });

  it("returns rich_bank when ≥4 memories exist", () => {
    const result = deriveMemoryEmptyState({
      memories: Array.from({ length: 4 }, (_, i) => makeMemory({ id: `m-${i}` })),
      suggestions: [],
    });
    expect(result.kind).toBe("rich_bank");
    expect(result.cta_href).toBe("/memory/controls");
  });

  it("treats archived memories as not-active for the variant decision", () => {
    const result = deriveMemoryEmptyState({
      memories: [
        makeMemory({ id: "a", archived: true }),
        makeMemory({ id: "b", archived: true }),
      ],
      suggestions: [makeSuggestion("s1")],
    });
    // 2 archived memories => active count = 0; 1 pending suggestion => just_meeting.
    expect(result.kind).toBe("just_meeting");
  });
});
