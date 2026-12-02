import { describe, expect, it } from "vitest";

import { deriveEveningReview } from "@/lib/notifications/derive-evening-review";
import { NOTIFICATION_FIXTURE_NOW } from "@/lib/notifications";

import { makePrefs } from "./_factories";

describe("deriveEveningReview", () => {
  it("returns null when prefs.evening_review_enabled is false", () => {
    const out = deriveEveningReview(
      {
        completed_tasks_count: 3,
        completed_highlights: ["Wrapped biology mock"],
        goal_progress: { goal_id: "goal-04", nudge: "Two steps tomorrow." },
        learning_thread: "Short blocks won today.",
        tomorrow_priorities: ["Walk", "Offsite notes"],
      },
      makePrefs({ evening_review_enabled: false }),
      NOTIFICATION_FIXTURE_NOW,
    );
    expect(out).toBeNull();
  });

  it("composes headline based on completed count", () => {
    const out = deriveEveningReview(
      {
        completed_tasks_count: 0,
        completed_highlights: [],
        goal_progress: { goal_id: null, nudge: "" },
        learning_thread: null,
        tomorrow_priorities: [],
      },
      makePrefs({ evening_review_enabled: true }),
      NOTIFICATION_FIXTURE_NOW,
    );
    expect(out).not.toBeNull();
    expect(out!.headline.toLowerCase()).toMatch(/quieter day/);
  });

  it("includes goal_id nudge in the headline when progress exists", () => {
    const out = deriveEveningReview(
      {
        completed_tasks_count: 2,
        completed_highlights: ["Brief draft"],
        goal_progress: { goal_id: "goal-04", nudge: "two short sessions tomorrow" },
        learning_thread: null,
        tomorrow_priorities: ["Walk"],
      },
      makePrefs({ evening_review_enabled: true }),
      NOTIFICATION_FIXTURE_NOW,
    );
    expect(out!.headline).toMatch(/two short sessions tomorrow/);
  });

  it("caps tomorrow_priorities at 5", () => {
    const out = deriveEveningReview(
      {
        completed_tasks_count: 5,
        completed_highlights: ["a", "b"],
        goal_progress: { goal_id: "g", nudge: "Keep momentum" },
        learning_thread: "Pattern observed.",
        tomorrow_priorities: ["1", "2", "3", "4", "5", "6", "7"],
      },
      makePrefs({ evening_review_enabled: true }),
      NOTIFICATION_FIXTURE_NOW,
    );
    expect(out!.tomorrow_priorities).toHaveLength(5);
  });

  it("confidence scales with input density", () => {
    const lean = deriveEveningReview(
      {
        completed_tasks_count: 0,
        completed_highlights: [],
        goal_progress: { goal_id: null, nudge: "" },
        learning_thread: null,
        tomorrow_priorities: [],
      },
      makePrefs({ evening_review_enabled: true }),
      NOTIFICATION_FIXTURE_NOW,
    );
    const rich = deriveEveningReview(
      {
        completed_tasks_count: 3,
        completed_highlights: ["a", "b", "c"],
        goal_progress: { goal_id: "g", nudge: "Two steps tomorrow." },
        learning_thread: "Daily journaling helps.",
        tomorrow_priorities: ["Walk", "Brief", "Reflection"],
      },
      makePrefs({ evening_review_enabled: true }),
      NOTIFICATION_FIXTURE_NOW,
    );
    expect(lean!.confidence).toBe("low");
    expect(rich!.confidence).toBe("high");
  });

  it("toggles acknowledgement copy when nothing moved", () => {
    const quiet = deriveEveningReview(
      {
        completed_tasks_count: 0,
        completed_highlights: [],
        goal_progress: { goal_id: null, nudge: "" },
        learning_thread: null,
        tomorrow_priorities: [],
      },
      makePrefs({ evening_review_enabled: true }),
      NOTIFICATION_FIXTURE_NOW,
    );
    expect(quiet!.optional_acknowledgement).toMatch(/nothing required/i);
  });
});
