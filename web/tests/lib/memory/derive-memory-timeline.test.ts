import { describe, expect, it } from "vitest";

import { deriveMemoryTimeline } from "@/lib/memory";
import { MEMORY_FIXTURE_NOW, fromNow } from "@/lib/memory/fixtures";

import { makeMemory } from "./_factories";

describe("deriveMemoryTimeline", () => {
  it("returns memories inside the 30-day horizon, newest first", () => {
    const result = deriveMemoryTimeline(
      [
        makeMemory({ id: "older", created_at: fromNow(-10) }),
        makeMemory({ id: "newer", created_at: fromNow(-2) }),
        makeMemory({ id: "newest", created_at: fromNow(-1) }),
      ],
      MEMORY_FIXTURE_NOW,
    );
    expect(result.map((m) => m.memory_id)).toEqual(["newest", "newer", "older"]);
  });

  it("drops memories older than the horizon", () => {
    const result = deriveMemoryTimeline(
      [
        makeMemory({ id: "new", created_at: fromNow(-3) }),
        makeMemory({ id: "old", created_at: fromNow(-100) }),
      ],
      MEMORY_FIXTURE_NOW,
    );
    expect(result.map((m) => m.memory_id)).toEqual(["new"]);
  });

  it("honors a custom horizon (7-day)", () => {
    const result = deriveMemoryTimeline(
      [
        makeMemory({ id: "recent", created_at: fromNow(-5) }),
        makeMemory({ id: "old", created_at: fromNow(-20) }),
      ],
      MEMORY_FIXTURE_NOW,
      7,
    );
    expect(result.map((m) => m.memory_id)).toEqual(["recent"]);
  });

  it("skips archived memories", () => {
    const result = deriveMemoryTimeline(
      [makeMemory({ id: "a", created_at: fromNow(-1), archived: true })],
      MEMORY_FIXTURE_NOW,
    );
    expect(result).toEqual([]);
  });

  it("infers category from the tag set", () => {
    const result = deriveMemoryTimeline(
      [
        makeMemory({ id: "goal", tags: ["goal"] }),
        makeMemory({ id: "book", tags: ["reading"] }),
        makeMemory({ id: "habit", tags: ["habit"] }),
        makeMemory({ id: "preference", tags: ["preference"] }),
        makeMemory({ id: "context" }),
      ],
      MEMORY_FIXTURE_NOW,
    );
    expect(result.find((m) => m.memory_id === "goal")?.category).toBe("goal");
    expect(result.find((m) => m.memory_id === "book")?.category).toBe("book");
    expect(result.find((m) => m.memory_id === "habit")?.category).toBe("routine");
    expect(result.find((m) => m.memory_id === "preference")?.category).toBe("preference");
    expect(result.find((m) => m.memory_id === "context")?.category).toBe("context");
  });
});
