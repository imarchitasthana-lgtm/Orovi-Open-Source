import { describe, expect, it } from "vitest";

import { deriveMemorySearch, type MemorySearchHit } from "@/lib/memory";

import { makeMemory } from "./_factories";

describe("deriveMemorySearch", () => {
  it("returns an empty array when query is empty", () => {
    const result = deriveMemorySearch([makeMemory({ id: "a", title: "Focus time" })], "");
    expect(result).toEqual([]);
  });

  it("returns an empty array when no memories match", () => {
    const result = deriveMemorySearch([makeMemory({ id: "a", title: "Morning run" })], "typescript");
    expect(result).toEqual([]);
  });

  it("titles score higher than descriptions for the same keyword", () => {
    const result = deriveMemorySearch(
      [
        makeMemory({ id: "title", title: "Focus session 25 minutes" }),
        makeMemory({ id: "body", title: "Other", description: "Focus session 25 minutes" }),
      ],
      "focus",
    );
    const titleHit = result.find((h) => h.memory_id === "title");
    const bodyHit = result.find((h) => h.memory_id === "body");
    expect(titleHit).toBeDefined();
    expect(bodyHit).toBeDefined();
    expect(titleHit!.score).toBeGreaterThan(bodyHit!.score);
  });

  it("matches against tags", () => {
    const result = deriveMemorySearch(
      [makeMemory({ id: "tagged", tags: ["ml", "learning"] })],
      "ml",
    );
    expect(result).toHaveLength(1);
    expect(result[0]?.matched_fields).toContain("tags");
  });

  it("matches against reason field with source_memory_id present", () => {
    const result = deriveMemorySearch(
      [makeMemory({ id: "reasoned", reason: "Used for focus suggestions" })],
      "focus",
    );
    expect(result).toHaveLength(1);
    expect(result[0]?.matched_fields).toContain("reason");
  });

  it("skips archived memories", () => {
    const result = deriveMemorySearch(
      [makeMemory({ id: "archived", title: "Focus session", archived: true })],
      "focus",
    );
    expect(result).toEqual([]);
  });

  it("orders ties by last_used_at desc", () => {
    const earlier = "2026-07-01T00:00:00Z";
    const later = "2026-08-01T00:00:00Z";
    const result = deriveMemorySearch(
      [
        makeMemory({ id: "a", title: "Focus session", last_used_at: earlier }),
        makeMemory({ id: "b", title: "Focus session", last_used_at: later }),
      ],
      "focus",
    );
    expect(result.map((h: MemorySearchHit) => h.memory_id)).toEqual(["b", "a"]);
  });
});
