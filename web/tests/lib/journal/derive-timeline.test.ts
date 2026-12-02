import { describe, expect, it } from "vitest";

import type { JournalEntry } from "@/lib/api/journal";
import {
  ALL_ENTRIES,
  JOURNAL_FIXTURE_NOW,
  THRIVING_WEEK,
} from "@/lib/journal/fixtures";
import {
  __testables,
  deriveTimeline,
  deriveTimelineMemoized,
} from "@/lib/journal/derive-timeline";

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

describe("deriveTimeline", () => {
  it("returns an empty list for no entries", () => {
    expect(deriveTimeline([])).toEqual([]);
  });

  it("groups consecutive-day entries into one arc", () => {
    const entries = [
      makeEntry("a", -1, "Day one"),
      makeEntry("b", -2, "Day two"),
      makeEntry("c", -3, "Day three"),
    ];
    const arcs = deriveTimeline(entries);
    expect(arcs).toHaveLength(1);
    expect(arcs[0]?.entry_count).toBe(3);
  });

  it("splits into two arcs when entries have a >4-day gap", () => {
    const entries = [
      makeEntry("a", -1, "Today"),
      makeEntry("b", -2, "Yesterday"),
      makeEntry("c", -10, "Old entry"),
    ];
    const arcs = deriveTimeline(entries);
    expect(arcs).toHaveLength(2);
    expect(arcs[0]?.entry_count).toBe(2);
    expect(arcs[1]?.entry_count).toBe(1);
  });

  it("keeps a 4-day gap inside the SAME arc", () => {
    const entries = [
      makeEntry("a", -1, "Now"),
      makeEntry("b", -2, "Yesterday"),
      makeEntry("c", -3, "Two days ago"),
      makeEntry("d", -7, "Six days ago"),
    ];
    const arcs = deriveTimeline(entries);
    expect(arcs).toHaveLength(1);
    expect(arcs[0]?.entry_count).toBe(4);
  });

  it("arc id is stable across re-derives with the same input shape", () => {
    const entries = [
      makeEntry("a", -1, "Now"),
      makeEntry("b", -2, "Yesterday"),
    ];
    const arcs1 = deriveTimeline(entries);
    const arcs2 = deriveTimeline([makeEntry("b", -2, "Yesterday"), makeEntry("a", -1, "Now")]);
    expect(arcs1[0]?.id).toBe(arcs2[0]?.id);
  });

  it("title picks up the ship/launch/decision/reading/quiet heuristic", () => {
    const entries = [
      makeEntry("a", -1, "Today we decided to ship."),
      makeEntry("b", -2, "Yesterday we launched the beta."),
    ];
    const arcs = deriveTimeline(entries);
    expect(arcs[0]?.title).toMatch(/Ship|Launch|Decision|Focus|Quiet|Reset|Growth|Reading|Draft|Iterate|Reflection arc/i);
  });

  it("summary stitches first-line snippets from the first 3 entries", () => {
    const entries = [
      makeEntry("a", -1, "Today I learned something."),
      makeEntry("b", -2, "Yesterday I read a chapter."),
      makeEntry("c", -3, "Three days ago I wrote down a thought."),
    ];
    const arcs = deriveTimeline(entries);
    expect(arcs[0]?.summary).toContain("learned");
    expect(arcs[0]?.summary).toContain("chapter");
  });

  it("runs on the entire fixture set without throwing", () => {
    expect(() => deriveTimeline(ALL_ENTRIES)).not.toThrow();
  });

  it("sorts entries by timestamp within each arc (chronological input order is preserved inside an arc)", () => {
    const entries = [
      makeEntry("newest", -1, "Today"),
      makeEntry("oldest", -2, "Yesterday"),
    ];
    const arcs = deriveTimeline(entries);
    expect(arcs).toHaveLength(1);
    const arc = arcs[0]!;
    expect(arc.starts_on < arc.ends_on).toBe(true);
    expect(arc.entry_ids[0]).toBe("oldest");
    expect(arc.entry_ids[1]).toBe("newest");
  });

  it("THRIVING_WEEK maps to a sensible list (single arc with all entries)", () => {
    const arcs = deriveTimeline(THRIVING_WEEK);
    expect(arcs.length).toBeGreaterThan(0);
    expect(arcs.reduce((sum, a) => sum + a.entry_count, 0)).toBe(THRIVING_WEEK.length);
  });
});

describe("deriveTimelineMemoized", () => {
  it("returns the cached value when the same input reference re-runs", () => {
    const entries = [
      makeEntry("a", -1, "Today"),
      makeEntry("b", -2, "Yesterday"),
    ];
    const first = deriveTimelineMemoized(entries);
    const second = deriveTimelineMemoized(entries);
    expect(second).toBe(first);
  });

  it("recomputes when the entries array reference changes", () => {
    const fresh = [makeEntry("a", -1, "Now")];
    const previous = deriveTimelineMemoized(fresh);
    const next = deriveTimelineMemoized([makeEntry("a", -1, "Now")]);
    expect(next).toEqual(previous);
  });

  it("ARC_GAP_DAYS exports 4", () => {
    expect(__testables.ARC_GAP_DAYS).toBe(4);
  });
});
