import { describe, expect, it } from "vitest";

import {
  deriveAutomationEmptyState,
  automationEmptyStateFor,
} from "@/lib/automation/derive-empty-state";

import { AUTOMATION_EMPTY_VARIANTS } from "@/lib/automation/types";

import { makeInputs } from "./_factories";

describe("deriveAutomationEmptyState", () => {
  it("returns 'first_setup' for default SAMPLE-style inputs (1 ready automation)", () => {
    const inputs = makeInputs();
    const empty = deriveAutomationEmptyState(inputs);
    expect(empty.variant).toBe("first_setup");
    expect(empty.cta_label.length).toBeGreaterThan(0);
    expect(empty.cta_href.startsWith("/")).toBe(true);
  });

  it("returns 'blank' when no automations, no suggestions, raw defaults", () => {
    const inputs = makeInputs({
      automations: [],
      suggestions: [],
      preferences: {
        default_paused: false,
        destructive_needs_elevation: false,
        max_concurrent_runs: 3,
        undo_window_hours: 24,
        quiet_hours_start: null,
        quiet_hours_end: null,
      },
    });
    expect(deriveAutomationEmptyState(inputs).variant).toBe("blank");
  });

  it("returns 'paused' when every automation is paused", () => {
    const inputs = makeInputs({
      automations: [
        {
          id: "a1",
          owner_id: "u1",
          name: "Paused 1",
          description: null,
          state: "paused",
          trigger: {
            kind: "schedule.weekly",
            cadence: { weekday: 0, hour: 9 },
            label: "Weekly",
          },
          conditions: [],
          actions: [],
          scope: {
            reads: [],
            writes: [],
            destructive_actions: [],
            cadence: { fires: "weekly", hour: 9, description: "Every week" },
            destructive_needs_elevation: false,
            disabled_by_user: false,
          },
          paused_at: null,
          disabled_reason: null,
          template_id: null,
          created_at: "2026-08-01T00:00:00.000Z",
          updated_at: "2026-08-01T00:00:00.000Z",
        },
      ],
    });
    expect(deriveAutomationEmptyState(inputs).variant).toBe("paused");
  });

  it("automationEmptyStateFor returns canonical copy for every variant", () => {
    for (const v of AUTOMATION_EMPTY_VARIANTS) {
      const state = automationEmptyStateFor(v);
      expect(state.variant).toBe(v);
      expect(state.headline.length).toBeGreaterThan(0);
      expect(state.body.length).toBeGreaterThan(0);
    }
  });
});
