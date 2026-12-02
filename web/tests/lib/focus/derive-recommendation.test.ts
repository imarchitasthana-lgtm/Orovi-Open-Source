import { describe, expect, it } from "vitest";

import {
  deriveRecommendationBundle,
  pickFocusDuration,
  pickFocusSlot,
  pickFocusTask,
  scoreFocusCandidate,
} from "@/lib/focus/derive-recommendation";
import { FOCUS_FIXTURE_NOW } from "@/lib/focus/constants";
import { SAMPLE_SESSION_INPUTS } from "@/lib/focus/fixtures";

const NOW = new Date(FOCUS_FIXTURE_NOW);

const FOCUS_MODES = ["deep_work", "creative", "learning", "planning", "custom"] as const;

describe("deriveRecommendationBundle", () => {
  it("is deterministic + non-null when SAMPLE inputs are used", () => {
    const bundle = deriveRecommendationBundle(SAMPLE_SESSION_INPUTS, NOW);
    expect(bundle.task).not.toBeNull();
    expect(bundle.task_reason).not.toBeNull();
    expect(bundle.recommended_duration_minutes).toBeGreaterThan(0);
    expect(bundle.headline.length).toBeGreaterThan(0);
    expect(FOCUS_MODES).toContain(bundle.recommended_mode);
  });

  it("ranks high-priority + soon-deadline tasks to the top", () => {
    const sorted = pickFocusTask(SAMPLE_SESSION_INPUTS.activeTasks, NOW);
    expect(sorted.task?.id).toBe("task-finish-biology");
  });

  it("returns null pickup when inbox is empty", () => {
    const sorted = pickFocusTask([], NOW);
    expect(sorted.task).toBeNull();
    expect(sorted.reason).toBeNull();
  });
});

describe("pickFocusSlot", () => {
  it("finds the first 90-min window in the sample calendar", () => {
    const result = pickFocusSlot(SAMPLE_SESSION_INPUTS.calendarContext, NOW);
    expect(result.startIso).not.toBeNull();
    expect(result.endIso).not.toBeNull();
    if (result.startIso && result.endIso) {
      const span =
        (Date.parse(result.endIso) - Date.parse(result.startIso)) / 60000;
      expect(span).toBeGreaterThanOrEqual(90);
    }
  });

  it("returns null when no 90-min window fits across all 3 days", () => {
    // Pack the working window of each of the next 3 days with 1-min
    // gap events so the slot picker has no 90-min window to surface.
    const packed = [];
    for (let dayOffset = 0; dayOffset <= 3; dayOffset += 1) {
      const anchorMs =
        Date.parse(NOW.toISOString()) + dayOffset * 24 * 60 * 60 * 1000;
      // 08:00 UTC = anchor at midnight UTC + 8 hours
      const dayStart = new Date(anchorMs);
      dayStart.setUTCHours(8, 0, 0, 0);
      // 18:00 UTC = 10 hours of contiguous minute-by-minute events.
      for (let i = 0; i < 600; i += 1) {
        const s = new Date(dayStart.getTime() + i * 60 * 1000).toISOString();
        const e = new Date(dayStart.getTime() + (i + 1) * 60 * 1000).toISOString();
        packed.push({ id: `e-${dayOffset}-${i}`, start_at: s, end_at: e, kind: "meeting" as const, title: "Meeting" });
      }
    }
    const result = pickFocusSlot(packed, NOW);
    expect(result.startIso).toBeNull();
  });
});

describe("pickFocusDuration", () => {
  it("honors the recent score band", () => {
    const focus = SAMPLE_SESSION_INPUTS.recentScores.find((s) => s.kind === "focus");
    if (!focus) throw new Error("fixture missing focus score");
    const peakOrStrong: number = pickFocusDuration(
      [{ ...focus, band: "peak_momentum" }],
      90,
    );
    const steady: number = pickFocusDuration([{ ...focus, band: "steady" }], 90);
    const quiet: number = pickFocusDuration([{ ...focus, band: "quiet_lately" }], 90);
    expect(peakOrStrong).toBe(90);
    expect(steady).toBe(45);
    expect(quiet).toBe(25);
  });

  it("falls back to DEFAULT_DURATION_MINUTES (90) when no focus score is provided", () => {
    expect(pickFocusDuration([], 60)).toBe(90);
  });
});

describe("scoreFocusCandidate", () => {
  it("scores high priority + soon-deadline above low priority no-deadline", () => {
    const a = scoreFocusCandidate(
      {
        id: "a",
        title: "A",
        status: "pending",
        priority: "high",
        deadline: "2026-08-12T20:00:00.000Z",
        estimated_minutes: 90,
        project_id: null,
        goal_id: null,
        energy: "deep_focus",
      },
      NOW,
    );
    const b = scoreFocusCandidate(
      {
        id: "b",
        title: "B",
        status: "pending",
        priority: "low",
        deadline: null,
        estimated_minutes: null,
        project_id: null,
        goal_id: null,
        energy: null,
      },
      NOW,
    );
    expect(a).toBeGreaterThan(b);
  });
});
