import { describe, expect, it } from "vitest";

import type { JournalEntry } from "@/lib/api/journal";
import {
  ALL_ENTRIES,
  JOURNAL_FIXTURE_NOW,
  SAMPLE_MEMORIES,
  SILENT_RECENTLY,
  THRIVING_WEEK,
} from "@/lib/journal/fixtures";
import { deriveInsights } from "@/lib/journal/derive-insights";

describe("deriveInsights", () => {
  it("thriving week fires a rhythm insight when there are 3+ distinct days in 7 days", () => {
    const out = deriveInsights(THRIVING_WEEK, JOURNAL_FIXTURE_NOW, []);
    const rhythm = out.find((i) => i.category === "rhythm");
    expect(rhythm).toBeDefined();
    expect(rhythm?.headline).toMatch(/Strong reflection rhythm/i);
  });

  it("silent window fires a rhythm insight when there are 7+ days since the latest entry", () => {
    const out = deriveInsights(SILENT_RECENTLY, JOURNAL_FIXTURE_NOW, []);
    const drift = out.find((i) => i.headline.match(/quiet/i));
    expect(drift).toBeDefined();
    expect(drift?.severity).toBe("advisory");
    expect(drift?.ctaHref).toBe("/journal/today");
  });

  it('single-entry week fires the "single reflection" advisory', () => {
    const oneEntry: JournalEntry[] = THRIVING_WEEK.slice(0, 1);
    const out = deriveInsights(oneEntry, JOURNAL_FIXTURE_NOW, []);
    const single = out.find((i) => i.headline.match(/single reflection/i));
    expect(single).toBeDefined();
  });

  it("freshly-verified memories surface as memory insights", () => {
    const fresh = SAMPLE_MEMORIES.slice(0, 1).map((mem) => ({
      ...mem,
      verified_at: new Date(JOURNAL_FIXTURE_NOW.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    }));
    const out = deriveInsights(THRIVING_WEEK, JOURNAL_FIXTURE_NOW, fresh);
    const memInsight = out.find((i) => i.category === "memory");
    expect(memInsight).toBeDefined();
    expect(memInsight?.ctaHref).toBe("/journal/memory");
  });

  it('detects a tag that appears 3+ times in the last 14 days as a "pattern" insight', () => {
    const focusEntries: JournalEntry[] = [
      ...THRIVING_WEEK,
      ...Array.from({ length: 4 }, (_, i) => ({
        id: `t-${i}`,
        profile_id: "00000000-0000-4000-8000-000000000001",
        entry_date: new Date(JOURNAL_FIXTURE_NOW.getTime() - (10 + i) * 24 * 60 * 60 * 1000).toISOString(),
        content: `note about focus ${i}`,
        content_format: "markdown",
        revision_id: 1,
        tags: ["focus", "growth"],
        entry_metadata: null,
        extraction_status: "complete",
        extraction_run_at: JOURNAL_FIXTURE_NOW.toISOString(),
        created_at: JOURNAL_FIXTURE_NOW.toISOString(),
        updated_at: JOURNAL_FIXTURE_NOW.toISOString(),
      })),
    ];
    const out = deriveInsights(focusEntries, JOURNAL_FIXTURE_NOW, []);
    const pattern = out.find((i) => i.category === "pattern");
    expect(pattern).toBeDefined();
    expect(pattern?.headline).toMatch(/focus/i);
  });

  it("emits a scope insight when the corpus exceeds 30 entries", () => {
    const many = Array.from({ length: 31 }, (_, i) => ({
      id: `m-${i}`,
      profile_id: "00000000-0000-4000-8000-000000000001",
      entry_date: new Date(JOURNAL_FIXTURE_NOW.getTime() - i * 24 * 60 * 60 * 1000).toISOString(),
      content: "Quiet day. Booked quiet time. Felt patient.",
      content_format: "markdown",
      revision_id: 1,
      tags: ["quiet"],
      entry_metadata: null,
      extraction_status: "complete",
      extraction_run_at: JOURNAL_FIXTURE_NOW.toISOString(),
      created_at: JOURNAL_FIXTURE_NOW.toISOString(),
      updated_at: JOURNAL_FIXTURE_NOW.toISOString(),
    }));
    const out = deriveInsights(many, JOURNAL_FIXTURE_NOW, []);
    const scope = out.find((i) => i.category === "scope");
    expect(scope).toBeDefined();
    expect(scope?.ctaHref).toBe("/journal/timeline");
  });

  it("returns deterministic output for the same input", () => {
    const a = deriveInsights(THRIVING_WEEK, JOURNAL_FIXTURE_NOW, SAMPLE_MEMORIES);
    const b = deriveInsights(THRIVING_WEEK, JOURNAL_FIXTURE_NOW, SAMPLE_MEMORIES);
    expect(a).toEqual(b);
  });

  it("runs on the entire fixture set without throwing", () => {
    expect(() => deriveInsights(ALL_ENTRIES, JOURNAL_FIXTURE_NOW, SAMPLE_MEMORIES)).not.toThrow();
  });
});
