import { describe, expect, it } from "vitest";

import { deriveDailyBriefing } from "@/lib/notifications/derive-daily-briefing";
import { NOTIFICATION_FIXTURE_NOW } from "@/lib/notifications";

import { makeBriefing, makePrefs } from "./_factories";

describe("deriveDailyBriefing", () => {
  it("returns null when daily_briefing_enabled is false", () => {
    const out = deriveDailyBriefing(
      {
        calendar: {
          next_event_title: null,
          next_event_in_min: null,
          free_blocks_today: 0,
          conflict_detected: false,
        },
        priorities: { overdue_tasks: 0, today_tasks: 0, deep_work_block_min: null },
        goal: {
          goal_id: null,
          goal_title: null,
          days_to_target: null,
          focus_recommendation: "Pick the goal-aligned task.",
        },
        journal: {
          last_entry_offset_days: null,
          suggested_now: false,
          suggested_prompt: null,
        },
      },
      makePrefs({ daily_briefing_enabled: false }),
      NOTIFICATION_FIXTURE_NOW,
    );
    expect(out).toBeNull();
  });

  it("composes headline from overdue items first", () => {
    const out = deriveDailyBriefing(
      {
        calendar: {
          next_event_title: null,
          next_event_in_min: null,
          free_blocks_today: 0,
          conflict_detected: false,
        },
        priorities: { overdue_tasks: 2, today_tasks: 0, deep_work_block_min: null },
        goal: {
          goal_id: null,
          goal_title: null,
          days_to_target: null,
          focus_recommendation: "Triage.",
        },
        journal: { last_entry_offset_days: null, suggested_now: false, suggested_prompt: null },
      },
      makePrefs(),
      NOTIFICATION_FIXTURE_NOW,
    );
    expect(out).not.toBeNull();
    expect(out!.headline).toMatch(/clear 2 overdue items/);
  });

  it("composes why-this-matters from calendar + goal hints", () => {
    const out = deriveDailyBriefing(
      {
        calendar: {
          next_event_title: "Strategy offsite",
          next_event_in_min: 90,
          free_blocks_today: 2,
          conflict_detected: false,
        },
        priorities: { overdue_tasks: 0, today_tasks: 4, deep_work_block_min: 90 },
        goal: {
          goal_id: "goal-04",
          goal_title: "Launch your business",
          days_to_target: 8,
          focus_recommendation: "Two short work sessions before lunch.",
        },
        journal: { last_entry_offset_days: 0, suggested_now: false, suggested_prompt: null },
      },
      makePrefs(),
      NOTIFICATION_FIXTURE_NOW,
    );
    expect(out!.why_this_matters).toMatch(/Strategy offsite/);
    expect(out!.why_this_matters).toMatch(/2 focus windows/);
    expect(out!.why_this_matters).toMatch(/lands in 8 days/);
  });

  it("composes focus_recommendation from block-size fallback when no overdue work", () => {
    const out = deriveDailyBriefing(
      {
        calendar: {
          next_event_title: null,
          next_event_in_min: null,
          free_blocks_today: 0,
          conflict_detected: false,
        },
        priorities: { overdue_tasks: 0, today_tasks: 3, deep_work_block_min: 90 },
        goal: {
          goal_id: null,
          goal_title: null,
          days_to_target: null,
          focus_recommendation: "",
        },
        journal: { last_entry_offset_days: 0, suggested_now: true, suggested_prompt: null },
      },
      makePrefs(),
      NOTIFICATION_FIXTURE_NOW,
    );
    expect(out!.focus_recommendation).toMatch(/longest focus block/);
  });

  it("computes confidence buckets calmly across categories", () => {
    const buckets = makeBriefing().confidence_buckets;
    expect(buckets.calendar).toBe("high");
    expect(buckets.goal).toBe("medium");
    expect(buckets.journal).toBe("high");
  });

  it("is idempotent: identical inputs produce identical briefing", () => {
    const a = deriveDailyBriefing(
      {
        calendar: {
          next_event_title: "Strategy offsite",
          next_event_in_min: 90,
          free_blocks_today: 2,
          conflict_detected: false,
        },
        priorities: { overdue_tasks: 0, today_tasks: 4, deep_work_block_min: 90 },
        goal: {
          goal_id: "goal-04",
          goal_title: "Launch your business",
          days_to_target: 21,
          focus_recommendation: "Two short work sessions.",
        },
        journal: { last_entry_offset_days: 0, suggested_now: false, suggested_prompt: null },
      },
      makePrefs(),
      NOTIFICATION_FIXTURE_NOW,
    );
    const b = deriveDailyBriefing(
      {
        calendar: {
          next_event_title: "Strategy offsite",
          next_event_in_min: 90,
          free_blocks_today: 2,
          conflict_detected: false,
        },
        priorities: { overdue_tasks: 0, today_tasks: 4, deep_work_block_min: 90 },
        goal: {
          goal_id: "goal-04",
          goal_title: "Launch your business",
          days_to_target: 21,
          focus_recommendation: "Two short work sessions.",
        },
        journal: { last_entry_offset_days: 0, suggested_now: false, suggested_prompt: null },
      },
      makePrefs(),
      NOTIFICATION_FIXTURE_NOW,
    );
    expect(a!.headline).toEqual(b!.headline);
    expect(a!.focus_recommendation).toEqual(b!.focus_recommendation);
  });
});
