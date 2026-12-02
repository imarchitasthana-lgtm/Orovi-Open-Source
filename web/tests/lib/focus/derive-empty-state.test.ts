import { describe, expect, it } from "vitest";

import { deriveFocusEmptyState, focusEmptyStateFor } from "@/lib/focus/derive-empty-state";
import type { FocusSessionInputs } from "@/lib/focus/types";
import { FOCUS_FIXTURE_NOW } from "@/lib/focus/constants";
import { SAMPLE_SESSION_INPUTS } from "@/lib/focus/fixtures";

const NOW = new Date(FOCUS_FIXTURE_NOW);

describe("deriveFocusEmptyState", () => {
  it("is deterministic against FOCUS_FIXTURE_NOW", () => {
    expect(deriveFocusEmptyState(SAMPLE_SESSION_INPUTS, NOW).variant).toBe("first_plan");
  });

  it("returns 'blank' when no tasks and no sessions", () => {
    const inputs: FocusSessionInputs = {
      activeTasks: [],
      calendarContext: [],
      recentScores: [],
      pinnedProject: null,
      recentSessions: [],
    };
    expect(deriveFocusEmptyState(inputs, NOW).variant).toBe("blank");
  });

  it("returns 'first_plan' when tasks exist but no recent sessions", () => {
    const inputs: FocusSessionInputs = {
      activeTasks: [
        {
          id: "t-1",
          title: "Task",
          status: "pending",
          priority: "high",
          energy: "deep_focus",
          deadline: null,
          estimated_minutes: 60,
          project_id: null,
          goal_id: null,
        },
      ],
      calendarContext: [],
      recentScores: [],
      pinnedProject: null,
      recentSessions: [],
    };
    expect(deriveFocusEmptyState(inputs, NOW).variant).toBe("first_plan");
  });

  it("returns 'all_caught_up' when recent sessions lie outside the 72-hour quiet window", () => {
    const old: FocusSessionInputs["recentSessions"][number] = {
      ...SAMPLE_SESSION_INPUTS.recentSessions[0],
      ended_running_at: "2026-07-20T11:00:00.000Z",
    } as FocusSessionInputs["recentSessions"][number];
    const inputs: FocusSessionInputs = {
      ...SAMPLE_SESSION_INPUTS,
      recentSessions: [old],
    };
    expect(deriveFocusEmptyState(inputs, NOW).variant).toBe("all_caught_up");
  });

  it("focusEmptyStateFor returns canonical copy for every variant", () => {
    for (const v of ["blank", "first_plan", "no_history", "all_caught_up"] as const) {
      const state = focusEmptyStateFor(v);
      expect(state.variant).toBe(v);
      expect(state.headline.length).toBeGreaterThan(0);
      expect(state.cta_label.length).toBeGreaterThan(0);
      expect(state.cta_href.startsWith("/")).toBe(true);
    }
  });
});
