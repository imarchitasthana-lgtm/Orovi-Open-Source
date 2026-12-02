import { describe, expect, it } from "vitest";

import { derivePillarCoverage, type CommandResult, type SearchableKind } from "@/lib/search";
import { SAMPLE_COMMAND_RESULTS } from "@/lib/search/fixtures";

import { makeSearchHit } from "./_factories";

function cmd(input: ReturnType<typeof makeSearchHit>, kind: SearchableKind): CommandResult {
  return { ...input, kind, score: 1, last_used_at: null };
}

describe("derivePillarCoverage", () => {
  it("returns zero counts across all kinds for empty input", () => {
    const coverage = derivePillarCoverage([]);
    expect(coverage.task).toBe(0);
    expect(coverage.goal).toBe(0);
    expect(coverage.project).toBe(0);
    expect(coverage.event).toBe(0);
    expect(coverage.journal).toBe(0);
    expect(coverage.reading).toBe(0);
    expect(coverage.note).toBe(0);
    expect(coverage.chat).toBe(0);
    expect(coverage.memory).toBe(0);
    expect(coverage.setting).toBe(0);
    expect(coverage.action).toBe(0);
    expect(coverage.route).toBe(0);
  });

  it("tallies each kind correctly", () => {
    const coverage = derivePillarCoverage([
      cmd(makeSearchHit({ id: "t", title: "review goals", category: "Tasks" }), "task"),
      cmd(makeSearchHit({ id: "g", title: "read books", category: "Goals" }), "goal"),
      cmd(makeSearchHit({ id: "j", title: "reflections", category: "Journal" }), "journal"),
      cmd(makeSearchHit({ id: "j2", title: "reflections 2", category: "Journal" }), "journal"),
    ]);
    expect(coverage.task).toBe(1);
    expect(coverage.goal).toBe(1);
    expect(coverage.journal).toBe(2);
    expect(coverage.project).toBe(0);
  });

  it("keeps zero-count kinds in the result (not dropped)", () => {
    const coverage = derivePillarCoverage([
      cmd(makeSearchHit({ id: "t", title: "review", category: "Tasks" }), "task"),
    ]);
    expect(coverage.note).toBe(0);
    expect(coverage.memory).toBe(0);
  });

  it("sums the kind counts to the input length", () => {
    const results = SAMPLE_COMMAND_RESULTS;
    const coverage = derivePillarCoverage(results);
    const sum = Object.values(coverage).reduce((acc, n) => acc + n, 0);
    expect(sum).toBe(results.length);
  });
});
