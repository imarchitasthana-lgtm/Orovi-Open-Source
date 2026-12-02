import { describe, expect, it } from "vitest";

import { deriveSearchState, type CommandResult, type SearchIntent } from "@/lib/search";
import { SAMPLE_AI_ANSWERS, SAMPLE_COMMAND_RESULTS, SAMPLE_QUICK_ACTIONS } from "@/lib/search";

import { makeSearchHit } from "./_factories";

describe("deriveSearchState", () => {
  it("returns idle when query is empty + keeps the recent/pinned/quick_actions lists", () => {
    const state = deriveSearchState({
      kind: "idle",
      recent_queries: ["a", "b", "c", "d", "e", "f", "g"],
      pinned: SAMPLE_COMMAND_RESULTS,
      quick_actions: SAMPLE_QUICK_ACTIONS,
    });
    expect(state.kind).toBe("idle");
    if (state.kind === "idle") {
      expect(state.recent_queries).toHaveLength(5);
      expect(state.pinned.length).toBeLessThanOrEqual(4);
      expect(state.quick_actions.length).toBeLessThanOrEqual(6);
    }
  });

  it("returns searching when query is non-empty with no results yet", () => {
    const state = deriveSearchState({ kind: "searching", query: "loading…" });
    expect(state.kind).toBe("searching");
    if (state.kind === "searching") {
      expect(state.query).toBe("loading…");
    }
  });

  it("returns results with the pinned intent + total + capped list", () => {
    const intent: SearchIntent = { kind: "search", raw: "x", query: "x", tag_filters: [], kind_filters: [] };
    const long = Array.from({ length: 30 }, (_, i) =>
      makeSearchHit({ id: `r-${i}`, title: "task focus", category: "Tasks" }) as unknown as CommandResult,
    );
    const state = deriveSearchState({ kind: "results", query: "focus", intent, results: long });
    if (state.kind !== "results") throw new Error("expected results");
    expect(state.results).toHaveLength(12);
    expect(state.total).toBe(30);
    expect(state.intent).toBe(intent);
  });

  it("returns ai_summarizing during in-flight summarize", () => {
    const state = deriveSearchState({ kind: "ai_summarizing", query: "?Find notes" });
    expect(state.kind).toBe("ai_summarizing");
  });

  it("returns ai_answer with the underlying CommandAnswer", () => {
    const answer = SAMPLE_AI_ANSWERS[0]!;
    const state = deriveSearchState({ kind: "ai_answer", query: answer.query, answer });
    if (state.kind !== "ai_answer") throw new Error("expected ai_answer");
    expect(state.answer).toBe(answer);
  });

  it("returns no_results with create_actions capped at 4", () => {
    const intent: SearchIntent = { kind: "ai-summarize", question: "Find notes" };
    const state = deriveSearchState({
      kind: "no_results",
      query: "Find notes",
      intent,
      create_actions: SAMPLE_QUICK_ACTIONS,
    });
    if (state.kind !== "no_results") throw new Error("expected no_results");
    expect(state.create_actions.length).toBeLessThanOrEqual(4);
    expect(state.intent).toBe(intent);
  });

  it("returns error carrying the message verbatim", () => {
    const state = deriveSearchState({
      kind: "error",
      query: "x",
      message: "Network unreachable",
    });
    if (state.kind !== "error") throw new Error("expected error");
    expect(state.message).toBe("Network unreachable");
    expect(state.query).toBe("x");
  });

  it("always caps idle lists — recent (5), pinned (4), quick_actions (6)", () => {
    const state = deriveSearchState({
      kind: "idle",
      recent_queries: Array.from({ length: 12 }, (_, i) => `q-${i}`),
      pinned: Array.from({ length: 12 }, (_, i) => makeSearchHit({ id: `p-${i}` }) as unknown as CommandResult),
      quick_actions: Array.from({ length: 12 }, (_, i) => ({
        id: `a-${i}`,
        label: `a-${i}`,
        href: "/",
      })),
    });
    if (state.kind !== "idle") throw new Error("expected idle");
    expect(state.recent_queries).toHaveLength(5);
    expect(state.pinned).toHaveLength(4);
    expect(state.quick_actions).toHaveLength(6);
  });
});
