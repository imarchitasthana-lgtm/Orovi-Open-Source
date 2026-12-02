import { describe, expect, it } from "vitest";

import { deriveMemoryInsights, type MemoryInsight } from "@/lib/memory";
import { MEMORY_FIXTURE_NOW } from "@/lib/memory/fixtures";

import { makeMemory } from "./_factories";

describe("deriveMemoryInsights", () => {
  it("returns an empty array when there are no memories", () => {
    expect(deriveMemoryInsights([], MEMORY_FIXTURE_NOW)).toEqual([]);
  });

  it("emits pattern_strength when a top memory has high importance ≥2 peers", () => {
    const insights = deriveMemoryInsights(
      [
        makeMemory({ id: "x", importance: 0.95 }),
        makeMemory({ id: "y", importance: 0.7 }),
        makeMemory({ id: "z", importance: 0.6 }),
      ],
      MEMORY_FIXTURE_NOW,
    );
    expect(insights.some((i) => i.category === "pattern_strength")).toBe(true);
  });

  it("does NOT emit pattern_strength when no memory crosses the high-importance threshold", () => {
    const insights = deriveMemoryInsights(
      [
        makeMemory({ id: "a", importance: 0.5 }),
        makeMemory({ id: "b", importance: 0.4 }),
        makeMemory({ id: "c", importance: 0.3 }),
      ],
      MEMORY_FIXTURE_NOW,
    );
    expect(insights.find((i) => i.category === "pattern_strength")).toBeUndefined();
  });

  it("emits memory_growth at the 6-active threshold", () => {
    const insights = deriveMemoryInsights(
      Array.from({ length: 6 }, (_, i) => makeMemory({ id: `m-${i}` })),
      MEMORY_FIXTURE_NOW,
    );
    expect(insights.find((i) => i.category === "memory_growth")).toBeDefined();
  });

  it("emits recurring_preference when ≥2 preference memories exist", () => {
    const insights = deriveMemoryInsights(
      [
        makeMemory({ id: "p1", source: "manual", tags: ["preference"] }),
        makeMemory({ id: "p2", source: "journal", tags: ["preference"] }),
      ],
      MEMORY_FIXTURE_NOW,
    );
    expect(insights.find((i) => i.category === "recurring_preference")).toBeDefined();
  });

  it("emits stale_memory when last_used_at is older than 60 days", () => {
    const longAgo = new Date(MEMORY_FIXTURE_NOW.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString();
    const insights = deriveMemoryInsights(
      [makeMemory({ id: "stale", last_used_at: longAgo })],
      MEMORY_FIXTURE_NOW,
    );
    const stale = insights.find((i) => i.category === "stale_memory");
    expect(stale).toBeDefined();
    expect(stale?.severity).toBe("advisory");
  });

  it("emits source_diversity when ≥4 distinct sources appear", () => {
    const insights = deriveMemoryInsights(
      [
        makeMemory({ id: "a", source: "conversation" }),
        makeMemory({ id: "b", source: "journal" }),
        makeMemory({ id: "c", source: "reading" }),
        makeMemory({ id: "d", source: "task" }),
      ],
      MEMORY_FIXTURE_NOW,
    );
    expect(insights.find((i) => i.category === "source_diversity")).toBeDefined();
  });

  it("drops archived memories before counting", () => {
    const insights = deriveMemoryInsights(
      [
        makeMemory({ id: "a", archived: true }),
        makeMemory({ id: "b", archived: true }),
        makeMemory({ id: "c", archived: true }),
        makeMemory({ id: "d", archived: true }),
        makeMemory({ id: "e", archived: true }),
        makeMemory({ id: "f", archived: true }),
      ],
      MEMORY_FIXTURE_NOW,
    );
    expect(insights.find((i) => i.category === "memory_growth")).toBeUndefined();
  });

  it("orders advisory insights first, then info, with deterministic id tiebreak", () => {
    const longAgo = new Date(MEMORY_FIXTURE_NOW.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString();
    const insights: MemoryInsight[] = deriveMemoryInsights(
      [
        makeMemory({ id: "a", importance: 0.95 }),
        makeMemory({ id: "b", importance: 0.4 }),
        makeMemory({ id: "c", importance: 0.4 }),
        makeMemory({ id: "stale", last_used_at: longAgo }),
      ],
      MEMORY_FIXTURE_NOW,
    );
    const firstCategory = insights[0]?.category;
    expect(firstCategory).toBe("stale_memory");
  });
});
