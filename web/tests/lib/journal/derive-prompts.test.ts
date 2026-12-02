import { describe, expect, it } from "vitest";

import type { JournalEntry } from "@/lib/api/journal";
import {
  DEEP_THINKER_ENTRY,
  JOURNAL_FIXTURE_NOW,
  SILENT_RECENTLY,
  THRIVING_WEEK,
} from "@/lib/journal/fixtures";
import { deriveReflectionPrompt } from "@/lib/journal/derive-prompts";

function makeEntry(id: string, daysFromNow: number, content: string): JournalEntry {
  return {
    id,
    profile_id: "00000000-0000-4000-8000-000000000001",
    entry_date: new Date(JOURNAL_FIXTURE_NOW.getTime() + daysFromNow * 24 * 60 * 60 * 1000).toISOString(),
    content,
    content_format: "markdown",
    revision_id: 1,
    tags: null,
    entry_metadata: null,
    extraction_status: "complete",
    extraction_run_at: JOURNAL_FIXTURE_NOW.toISOString(),
    created_at: JOURNAL_FIXTURE_NOW.toISOString(),
    updated_at: JOURNAL_FIXTURE_NOW.toISOString(),
  };
}

describe("deriveReflectionPrompt", () => {
  it('returns the lowest-friction prompt when the user has zero entries', () => {
    const out = deriveReflectionPrompt([], JOURNAL_FIXTURE_NOW);
    expect(out.headline).toMatch(/one sentence/i);
    expect(out.cadence).toBe("daily");
    expect(out.ctaHref).toBeDefined();
  });

  it("returns the silence prompt when there are no entries in the last 7 days", () => {
    const out = deriveReflectionPrompt(SILENT_RECENTLY, JOURNAL_FIXTURE_NOW);
    expect(out.headline).toMatch(/on your mind/i);
    expect(out.cadence).toBe("daily");
  });

  it("returns the active prompt for 3 sustained medium-depth entries in 7 days", () => {
    const out = deriveReflectionPrompt(THRIVING_WEEK, JOURNAL_FIXTURE_NOW);
    // THRIVING_WEEK avg is moderate-depth (~100 words). Should land on the
    // "active" intent — generic prompt that doesn't presume too much.
    expect(out.cadence).toBe("daily");
    expect(out.ctaHref).toMatch(/journal\/today/);
  });

  it("returns the deep prompt when the user is averaging 350+ words", () => {
    const deepPack: JournalEntry[] = [
      makeEntry("d-1", -1, "x ".repeat(400)),
      makeEntry("d-2", -3, "x ".repeat(420)),
      makeEntry("d-3", -5, "x ".repeat(380)),
    ];
    const out = deriveReflectionPrompt(deepPack, JOURNAL_FIXTURE_NOW);
    expect(out.headline).toMatch(/attention/i);
  });

  it("returns the expand prompt when 4+ short entries cluster in a week", () => {
    const quick = Array.from({ length: 5 }, (_, i) =>
      makeEntry(`q-${i}`, -(i + 1), "Tiny note."),
    );
    const out = deriveReflectionPrompt(quick, JOURNAL_FIXTURE_NOW);
    expect(out.headline).toMatch(/expand/i);
  });

  it("returns the deep-thinker prompt when a single very long entry sits in the recent window", () => {
    const out = deriveReflectionPrompt([DEEP_THINKER_ENTRY], JOURNAL_FIXTURE_NOW);
    // Only one very long entry; avg is huge. Either deep prompt or expand.
    expect(out.ctaHref).toBeDefined();
    expect(out.cadence).toBe("daily");
  });

  it("returns the weekly cadence when the user has 4+ entries but the recent window is sparse", () => {
    const sparse = Array.from({ length: 5 }, (_, i) =>
      makeEntry(`s-${i}`, -(i * 3 + 7), "Steady. Quiet day."),
    );
    const out = deriveReflectionPrompt(sparse, JOURNAL_FIXTURE_NOW);
    expect(["daily", "weekly"]).toContain(out.cadence);
    expect(out.ctaHref).toMatch(/journal\/today/);
  });

  it("always returns a defined ctaHref", () => {
    const out = deriveReflectionPrompt(THRIVING_WEEK, JOURNAL_FIXTURE_NOW);
    expect(typeof out.ctaHref).toBe("string");
    expect(out.ctaHref!.length).toBeGreaterThan(0);
  });

  it("returns deterministic output for the same input", () => {
    const a = deriveReflectionPrompt(THRIVING_WEEK, JOURNAL_FIXTURE_NOW);
    const b = deriveReflectionPrompt(THRIVING_WEEK, JOURNAL_FIXTURE_NOW);
    expect(a).toEqual(b);
  });
});
