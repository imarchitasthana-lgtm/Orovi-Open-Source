import { describe, expect, it } from "vitest";

import { deriveSearchRank, SEARCH_FIXTURE_NOW } from "@/lib/search";

import { makeSearchHit } from "./_factories";

describe("deriveSearchRank", () => {
  it("returns an empty array when query is empty", () => {
    const ranked = deriveSearchRank(
      [makeSearchHit({ id: "a", title: "Anything" })],
      "",
      SEARCH_FIXTURE_NOW,
    );
    expect(ranked).toEqual([]);
  });

  it("projects each hit into a CommandResult with a Closed-set kind", () => {
    const ranked = deriveSearchRank(
      [makeSearchHit({ id: "a", title: "deep work", category: "Tasks" })],
      "deep work",
      SEARCH_FIXTURE_NOW,
    );
    expect(ranked).toHaveLength(1);
    expect(ranked[0]?.kind).toBe("task");
    expect(ranked[0]?.score).toBeGreaterThan(0);
  });

  it("title matches score higher than preview matches", () => {
    const ranked = deriveSearchRank(
      [
        makeSearchHit({ id: "title", title: "focus session", preview: "irrelevant body" }),
        makeSearchHit({ id: "preview", title: "Other", preview: "focus session here" }),
      ],
      "focus",
      SEARCH_FIXTURE_NOW,
    );
    const titleHit = ranked.find((r) => r.id === "title");
    const previewHit = ranked.find((r) => r.id === "preview");
    expect(titleHit).toBeDefined();
    expect(previewHit).toBeDefined();
    expect(titleHit!.score).toBeGreaterThan(previewHit!.score);
  });

  it("recency decays older items below freshly-touched ones", () => {
    const ranked = deriveSearchRank(
      [
        makeSearchHit({
          id: "fresh",
          title: "focus",
          category: "Tasks",
          lastOffset: -1,
        }),
        makeSearchHit({
          id: "old",
          title: "focus",
          category: "Tasks",
          lastOffset: -200,
        }),
      ],
      "focus",
      SEARCH_FIXTURE_NOW,
    );
    const fresh = ranked.find((r) => r.id === "fresh");
    const old = ranked.find((r) => r.id === "old");
    expect(fresh).toBeDefined();
    expect(old).toBeDefined();
    expect(fresh!.score).toBeGreaterThan(old!.score);
  });

  it("respects kind filters from intent (`@`-scoped search)", () => {
    const ranked = deriveSearchRank(
      [
        makeSearchHit({ id: "task", title: "focus", category: "Tasks" }),
        makeSearchHit({ id: "journal", title: "focus", category: "Journal" }),
      ],
      "@tasks focus",
      SEARCH_FIXTURE_NOW,
    );
    expect(ranked.find((r) => r.id === "task")).toBeDefined();
    expect(ranked.find((r) => r.id === "journal")).toBeUndefined();
  });

  it("falls back to kind=route when an upstream category is unrecognized", () => {
    const ranked = deriveSearchRank(
      [makeSearchHit({ id: "x", title: "focus now", category: "Unmapped Sampler" })],
      "focus",
      SEARCH_FIXTURE_NOW,
    );
    expect(ranked[0]?.kind).toBe("route");
  });

  it("exact title match scores substantially higher than partial", () => {
    const ranked = deriveSearchRank(
      [
        makeSearchHit({ id: "exact", title: "focus", category: "Tasks" }),
        makeSearchHit({ id: "partial", title: "focus session", category: "Tasks" }),
      ],
      "focus",
      SEARCH_FIXTURE_NOW,
    );
    const exact = ranked.find((r) => r.id === "exact");
    const partial = ranked.find((r) => r.id === "partial");
    expect(exact!.score).toBeGreaterThan(partial!.score);
  });

  it("drops hits below MIN_SCORE", () => {
    const ranked = deriveSearchRank(
      [makeSearchHit({ id: "a", title: "Quarterly Plan", category: "Goals" })],
      "xyz_zzz",
      SEARCH_FIXTURE_NOW,
    );
    expect(ranked).toEqual([]);
  });

  it("caps the result list at MAX_RESULTS", () => {
    const hits = Array.from({ length: 30 }, (_, i) =>
      makeSearchHit({ id: `h-${i}`, title: "focus session", category: "Tasks" }),
    );
    const ranked = deriveSearchRank(hits, "focus", SEARCH_FIXTURE_NOW);
    expect(ranked).toHaveLength(12);
  });

  it("preserves the match diagnostic in the projection", () => {
    const ranked = deriveSearchRank(
      [makeSearchHit({ id: "a", title: "focus today", category: "Tasks" })],
      "focus",
      SEARCH_FIXTURE_NOW,
    );
    expect(ranked[0]?.match?.field).toBe("title");
    expect(ranked[0]?.match?.term).toBe("focus");
    expect(ranked[0]?.match?.score_contribution).toBeGreaterThan(0);
  });
});
