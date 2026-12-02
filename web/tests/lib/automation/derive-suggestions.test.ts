import { describe, expect, it } from "vitest";

import {
  deriveSuggestions,
  visibleSuggestions,
} from "@/lib/automation/derive-suggestions";
import type { AutomationSuggestion } from "@/lib/automation";

import { isoOffset, makeInputs, AUTOMATION_TEST_FIXTURE_NOW } from "./_factories";

const NOW = new Date(AUTOMATION_TEST_FIXTURE_NOW);

describe("deriveSuggestions", () => {
  it("emits a recurring-task suggestion when a task retitles 3× weekly", () => {
    const inputs = makeInputs({
      habits: {
        tasks: [
          {
            id: "t1",
            title: "Review weekly goals",
            status: "completed",
            priority: "medium",
            created_at: isoOffset(-24 * 7),
            deadline: null,
            goal_id: null,
            recurrence_pattern: "weekly",
          },
          {
            id: "t2",
            title: "Review weekly goals",
            status: "completed",
            priority: "medium",
            created_at: isoOffset(-24 * 14),
            deadline: null,
            goal_id: null,
            recurrence_pattern: "weekly",
          },
          {
            id: "t3",
            title: "Review weekly goals",
            status: "completed",
            priority: "medium",
            created_at: isoOffset(-24 * 21),
            deadline: null,
            goal_id: null,
            recurrence_pattern: "weekly",
          },
        ],
        goals: [],
        calendar: [],
        journal: [],
        knowledge: [],
      },
    });
    const suggestions = deriveSuggestions(inputs, NOW);
    const recurring = suggestions.find(
      (s) => s.basis.kind === "recurring_task_pattern",
    );
    expect(recurring).toBeDefined();
  });

  it("emits a journal-cadence suggestion when 4 entries exist this week", () => {
    // Populate the calendar with realistic events so the
    // calendar_blank_pattern detector doesn’t crowd the
    // journal_cadence suggestion out of the top 3 (both score
    // 70% confidence when the calendar is empty).
    const calendar = Array.from({ length: 14 }).map((_, i) => ({
      id: `c-${i}`,
      start_at: isoOffset(-24 * i - 2),
      end_at: isoOffset(-24 * i - 1),
      kind: "personal" as const,
      title: "Placeholder",
    }));
    const inputs = makeInputs({
      habits: {
        tasks: [],
        goals: [],
        calendar,
        journal: [
          { id: "j1", created_at: isoOffset(-24 * 1), title: null, excerpt: "x" },
          { id: "j2", created_at: isoOffset(-24 * 2), title: null, excerpt: "x" },
          { id: "j3", created_at: isoOffset(-24 * 4), title: null, excerpt: "x" },
          { id: "j4", created_at: isoOffset(-24 * 5), title: null, excerpt: "x" },
        ],
        knowledge: [],
      },
    });
    const suggestions = deriveSuggestions(inputs, NOW);
    const cadence = suggestions.find((s) => s.basis.kind === "journal_cadence");
    expect(cadence).toBeDefined();
  });

  it("emits a goal_milestone_gap suggestion when a goal hasn't progressed in 30 days", () => {
    const inputs = makeInputs({
      habits: {
        tasks: [],
        goals: [
          {
            id: "g1",
            title: "Biology exam prep",
            status: "active",
            last_progress_at: isoOffset(-24 * 30),
            milestones: [],
          },
        ],
        calendar: [],
        journal: [],
        knowledge: [],
      },
    });
    const suggestions = deriveSuggestions(inputs, NOW);
    const gap = suggestions.find((s) => s.basis.kind === "goal_milestone_gap");
    expect(gap).toBeDefined();
  });

  it("filters out suggestions below the visible threshold", () => {
    const hidden: AutomationSuggestion[] = [
      {
        id: "low",
        basis: { kind: "recurring_task_pattern", task_title_sample: "x", weekly_count: 1 },
        proposed_name: "x",
        proposed_description: "",
        proposed_trigger_kind: "schedule.weekly",
        proposed_action_kinds: ["create_task"],
        confidence_pct: 30,
        rationale: "low",
        status: "open" as const,
      },
    ];
    const visible = visibleSuggestions(hidden);
    expect(visible.length).toBe(0);
  });
});
