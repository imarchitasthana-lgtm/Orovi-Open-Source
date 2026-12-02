import { describe, expect, it } from "vitest";

import type { Task } from "@/lib/api/tasks";
import { __testables, deriveFocus, explainTopMove } from "@/lib/tasks/focus-recommendation";

const NOW = new Date("2026-07-28T12:00:00.000Z");

function makeTask(over: Partial<Task> = {}): Task {
  return {
    id: "00000000-0000-0000-0000-000000000001",
    household_id: "00000000-0000-0000-0000-000000000002",
    owner_id: "00000000-0000-0000-0000-000000000003",
    created_by_id: "00000000-0000-0000-0000-000000000003",
    assigned_to_id: "00000000-0000-0000-0000-000000000003",
    title: "Read chapter 1",
    description: null,
    task_type: "general",
    priority: "medium",
    status: "pending",
    deadline: null,
    estimated_minutes: null,
    progress_percent: 0,
    recurrence_freq: "none",
    completed_at: null,
    subtasks: [],
    created_at: "2026-07-25T12:00:00.000Z",
    ...over,
  };
}

describe("deriveFocus", () => {
  it("keeps blocked tasks out of the actionable focus list", () => {
    const ready = makeTask({ id: "ready" });
    const blocked = makeTask({ id: "blocked", priority: "high", blocked_by_ids: ["ready"] });
    expect(deriveFocus([blocked, ready], NOW).ladder.map((task) => task.id)).toEqual(["ready"]);
  });
  it("returns empty arrays + null reason when no tasks exist", () => {
    const r = deriveFocus([], NOW);
    expect(r.primary).toEqual([]);
    expect(r.secondary).toEqual([]);
    expect(r.hiddenCount).toBe(0);
    expect(r.whyMoved).toBeNull();
  });

  it(`caps primary at ${__testables.MAX_PRIMARY} (3) and secondary at ${__testables.MAX_SECONDARY} (3)`, () => {
    const tasks = Array.from({ length: 10 }, (_, i) =>
      makeTask({
        id: `id-${i}`,
        title: `task ${i}`,
        priority: "high",
        deadline: `2026-08-${(i + 1).toString().padStart(2, "0")}T09:00:00.000Z`,
      }),
    );

    const r = deriveFocus(tasks, NOW);
    expect(r.primary.length).toBe(3);
    expect(r.secondary.length).toBe(3);
    expect(r.hiddenCount).toBe(4);
  });

  it("ignores completed and archived tasks", () => {
    const open = makeTask({ id: "open", title: "open" });
    const done = makeTask({
      id: "done",
      title: "done",
      status: "completed",
      deadline: "2026-07-28T11:00:00.000Z",
    });
    const archived = makeTask({
      id: "arch",
      title: "arch",
      status: "archived",
    });
    const r = deriveFocus([open, done, archived], NOW);
    expect(r.ladder.map((t) => t.id)).toEqual(["open"]);
    expect(r.whyMoved).toBeNull();
  });

  it("ranks deadline-soonest high-priority first", () => {
    const overdue = makeTask({
      id: "overdue",
      title: "was due yesterday",
      deadline: "2026-07-27T09:00:00.000Z",
      priority: "low",
    });
    const nextWeek = makeTask({
      id: "next-week",
      title: "next week",
      deadline: "2026-08-04T09:00:00.000Z",
      priority: "high",
    });
    const r = deriveFocus([nextWeek, overdue], NOW);
    expect(r.primary[0]?.id).toBe("overdue");
  });

  it("returns the why-moved reason that names the top task", () => {
    const overdue = makeTask({
      title: "Return library book",
      deadline: "2026-07-27T09:00:00.000Z",
      priority: "low",
    });
    const r = deriveFocus([overdue], NOW);
    expect(r.whyMoved).toContain("Return library book");
    expect(r.whyMoved?.toLowerCase()).toContain("overdue");
  });

  it("returns null why-moved when no signal was strong enough", () => {
    const far = makeTask({
      title: "Plan vacation",
      priority: "low",
      deadline: "2026-09-01T09:00:00.000Z",
    });
    const r = deriveFocus([far], NOW);
    expect(r.whyMoved).toBeNull();
  });

  it("is deterministic", () => {
    const tasks = Array.from({ length: 6 }, (_, i) =>
      makeTask({
        id: `id-${i}`,
        title: `task ${i}`,
        priority: "medium",
        deadline: `2026-08-${(i + 1).toString().padStart(2, "0")}T09:00:00.000Z`,
      }),
    );
    const a = deriveFocus(tasks, NOW);
    const b = deriveFocus(tasks, NOW);
    expect(a).toEqual(b);
  });
});

describe("explainTopMove", () => {
  it("favors an overdue task over any other signal", () => {
    const t = makeTask({ title: "X", deadline: "2026-07-27T08:00:00.000Z" });
    expect(explainTopMove(t, NOW)?.toLowerCase()).toContain("overdue");
  });

  it("uses 'due today' for tasks under 24h away", () => {
    const t = makeTask({
      title: "Y",
      deadline: new Date(NOW.getTime() + 6 * 60 * 60 * 1000).toISOString(),
    });
    expect(explainTopMove(t, NOW)?.toLowerCase()).toContain("today");
  });

  it("uses 'due soon' for tasks under 72h away", () => {
    const t = makeTask({
      title: "Z",
      deadline: new Date(NOW.getTime() + 48 * 60 * 60 * 1000).toISOString(),
    });
    expect(explainTopMove(t, NOW)?.toLowerCase()).toContain("due soon");
  });

  it("falls through to a high-priority framing when no deadline", () => {
    const t = makeTask({ title: "Hard thing", priority: "high" });
    expect(explainTopMove(t, NOW)?.toLowerCase()).toContain("high priority");
  });

  it("returns null when nothing meaningful happened", () => {
    const t = makeTask({ title: "Someday plan", priority: "low" });
    expect(explainTopMove(t, NOW)).toBeNull();
  });

  it("returns null when task is undefined", () => {
    expect(explainTopMove(undefined, NOW)).toBeNull();
  });
});
