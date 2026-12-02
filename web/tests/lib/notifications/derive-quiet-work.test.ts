import { describe, expect, it } from "vitest";

import {
  __testables,
  deriveQuietWork,
  summarizeQuietWorkKind,
} from "@/lib/notifications/derive-quiet-work";
import { NOTIFICATION_FIXTURE_NOW } from "@/lib/notifications";

import { makeQuietWorkEntry } from "./_factories";

describe("deriveQuietWork", () => {
  it("returns a QuietWork shape with at least one entry", () => {
    const out = deriveQuietWork({
      entries: [makeQuietWorkEntry()],
      now: NOTIFICATION_FIXTURE_NOW,
    });
    expect(out.entries).toHaveLength(1);
    expect(out.count).toBe(1);
    expect(out.headline).toMatch(/Quiet intelligence at work/i);
  });

  it("sorts entries newest first", () => {
    const older = makeQuietWorkEntry({
      kind: "conflict_detected",
      occurred_at: new Date("2026-08-01T08:00:00Z"),
    });
    const newer = makeQuietWorkEntry({
      kind: "memory_consolidated",
      occurred_at: new Date("2026-08-06T08:00:00Z"),
    });
    const out = deriveQuietWork({
      entries: [older, newer],
      now: NOTIFICATION_FIXTURE_NOW,
    });
    expect(out.entries[0]!.kind).toBe("memory_consolidated");
    expect(out.entries[1]!.kind).toBe("conflict_detected");
  });

  it("caps the resulting list at 12 entries", () => {
    const many = Array.from({ length: 20 }, (_, i) =>
      makeQuietWorkEntry({
        kind: "conflict_detected",
        summary: `Entry ${i}`,
        occurred_at: new Date(NOTIFICATION_FIXTURE_NOW.getTime() - i * 1000),
      }),
    );
    const out = deriveQuietWork({ entries: many, now: NOTIFICATION_FIXTURE_NOW });
    expect(out.entries).toHaveLength(12);
    expect(out.count).toBe(12);
  });

  it("exposes busy / resting headlines based on entry count", () => {
    const { composeHeadline } = __testables;
    expect(composeHeadline(0)).toMatch(/resting/i);
    expect(composeHeadline(1)).toMatch(/Quiet intelligence at work/);
    expect(composeHeadline(5)).toMatch(/busy day/i);
  });

  it("falls back to a system-flavored summary for unknown kinds", () => {
    expect(summarizeQuietWorkKind("conflict_detected")).toMatch(/conflict/i);
    expect(summarizeQuietWorkKind("silent_review_prepared")).toMatch(/weekly review/i);
  });
});
