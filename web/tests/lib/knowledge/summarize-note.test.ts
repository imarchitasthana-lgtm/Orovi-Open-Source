import { describe, expect, it } from "vitest";

import type { Note } from "@/lib/knowledge";
import {
  __testables as internals,
  summarizeNote,
} from "@/lib/knowledge/summarize-note";

function makeNote(body: string, overrides: Partial<Note> = {}): Note {
  return {
    id: "n",
    owner_id: "00000000-0000-4000-8000-000000000001",
    household_id: "00000000-0000-4000-8000-000000000002",
    title: overrides.title ?? "Test note",
    body,
    format: overrides.format ?? "text",
    tags: [],
    collection_id: null,
    created_at: "2026-08-01T12:00:00Z",
    updated_at: "2026-08-01T12:00:00Z",
    last_viewed_at: null,
    related_note_ids: [],
    related_goal_ids: [],
    related_task_ids: [],
    related_journal_ids: [],
  };
}

describe("summarizeNote", () => {
  it("returns a one-line summary capped at 240 chars", () => {
    const long = "x".repeat(1000) + ".";
    const summary = summarizeNote(makeNote(long));
    expect(summary.one_line.length).toBeLessThanOrEqual(
      internals.ONE_LINE_CAP,
    );
    expect(summary.one_line.endsWith("…")).toBe(true);
  });

  it("returns up to 4 key_points", () => {
    const body = Array.from({ length: 8 }, (_, i) => `Sentence number ${i + 1}.`).join(" ");
    const summary = summarizeNote(makeNote(body));
    expect(summary.key_points.length).toBeLessThanOrEqual(
      internals.KEY_POINTS_CAP,
    );
  });

  it("captures imperative action items via markers", () => {
    const body =
      "Refactor audit: TODO list the escape hatches. " +
      "We should re-test the bridge. " +
      "Plan next milestone for Monday.";
    const summary = summarizeNote(makeNote(body));
    expect(summary.action_items.length).toBeGreaterThan(0);
    expect(summary.action_items.length).toBeLessThanOrEqual(
      internals.ACTION_ITEMS_CAP,
    );
  });

  it("captures bullet-style action items when no markers present", () => {
    const body = [
      "Just an observation here.",
      "- Write the audit report",
      "- Schedule the review",
    ].join("\n");
    const summary = summarizeNote(makeNote(body));
    expect(summary.action_items.length).toBe(2);
  });

  it("captures questions from sentence-final `?` only", () => {
    const body =
      "Note about types. Should I migrate to strict mode? " +
      "What about the bridge code? Last observation with no question mark.";
    const summary = summarizeNote(makeNote(body));
    expect(summary.questions.length).toBe(2);
  });

  it("returns empty arrays for a body that reveals no structure", () => {
    const summary = summarizeNote(makeNote(""));
    expect(summary.one_line).toBe("Test note");
    expect(summary.key_points).toEqual([]);
    expect(summary.action_items).toEqual([]);
    expect(summary.questions).toEqual([]);
  });
});
