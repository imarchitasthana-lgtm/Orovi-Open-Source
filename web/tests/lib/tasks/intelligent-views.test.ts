import { describe, expect, it } from "vitest";

import type { Task } from "@/lib/api/tasks";
import {
  __testables,
  resolveView,
  scoreTask,
  views,
  VIEW_KEYS,
  type ViewKey,
} from "@/lib/tasks/intelligent-views";

/**
 * Build a deterministic Task fixture for view tests. Timestamps are
 * pinned so the "now" arg can be a fixed Date and every score
 * becomes reproducible across runs.
 */
function makeTask(overrides: Partial<Task> = {}): Task {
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
    created_at: "2026-07-20T12:00:00.000Z",
    ...overrides,
  };
}

const NOW = new Date("2026-07-28T12:00:00.000Z");

describe("intelligent-views", () => {
  describe("VIEW_KEYS + resolveView", () => {
    it("exposes the nine spec view keys", () => {
      expect(VIEW_KEYS).toEqual([
        "today",
        "this_week",
        "high_impact",
        "quick_wins",
        "waiting",
        "deep_work",
        "needs_review",
        "recently_added",
        "ai_suggested",
      ]);
    });

    it("resolveView falls back to today for unknown slugs", () => {
      const view = resolveView("not-real");
      expect(view.key).toBe("today");
    });

    it("resolveView falls back to today for null/undefined", () => {
      expect(resolveView(null).key).toBe("today");
      expect(resolveView(undefined).key).toBe("today");
    });

    it("every view key has a non-empty label, blurb, empty title and description", () => {
      for (const key of VIEW_KEYS) {
        const v = views[key];
        expect(v.label.length, `${key} label`).toBeGreaterThan(0);
        expect(v.blurb.length, `${key} blurb`).toBeGreaterThan(0);
        expect(v.empty.title.length, `${key} empty title`).toBeGreaterThan(0);
        expect(v.empty.description.length, `${key} empty description`).toBeGreaterThan(0);
      }
    });
  });

  describe("today view", () => {
    it("includes tasks with deadline today and skips non-open statuses", () => {
      const today = makeTask({
        id: "1",
        title: "Today deadline",
        deadline: "2026-07-28T20:00:00.000Z",
        status: "pending",
      });
      const tomorrow = makeTask({
        id: "2",
        title: "Tomorrow deadline",
        deadline: "2026-07-29T09:00:00.000Z",
      });
      const noDeadline = makeTask({ id: "3", title: "No deadline" });
      const completed = makeTask({
        id: "4",
        title: "Today done",
        deadline: "2026-07-28T11:00:00.000Z",
        status: "completed",
      });

      const out = views.today.apply([today, tomorrow, noDeadline, completed], NOW);
      expect(out.map((t) => t.id)).toEqual(["1"]);
    });

    it("includes overdue tasks", () => {
      const overdue = makeTask({
        title: "Was due yesterday",
        deadline: "2026-07-27T20:00:00.000Z",
      });
      const out = views.today.apply([overdue], NOW);
      expect(out).toHaveLength(1);
    });
  });

  describe("week / quick / deep / waiting views", () => {
    it("this_week captures the next seven days inclusive", () => {
      const far = makeTask({
        title: "10 days out",
        deadline: "2026-08-07T09:00:00.000Z",
      });
      const close = makeTask({
        title: "In six days",
        deadline: "2026-08-03T09:00:00.000Z",
      });
      const out = views.this_week.apply([far, close], NOW);
      expect(out.map((t) => t.title)).toEqual(["In six days"]);
    });

    it("quick_wins filters to under 25 minutes", () => {
      const quick = makeTask({
        title: "send email",
        estimated_minutes: 10,
        status: "in_progress",
      });
      const medium = makeTask({
        title: "review deck",
        estimated_minutes: 45,
      });
      const deep = makeTask({
        title: "deep dive",
        estimated_minutes: 120,
      });
      const out = views.quick_wins.apply([quick, medium, deep], NOW);
      expect(out.map((t) => t.title)).toEqual(["send email"]);
    });

    it("deep_work filters to ≥ 60 minutes", () => {
      // Both tasks lack a deadline (tie on byDeadline) — the comparator
      // falls to localeCompare, so order is alphabetical rather than
      // estimate-ordered.
      const deep1 = makeTask({ title: "a", estimated_minutes: 90 });
      const deep2 = makeTask({ title: "b", estimated_minutes: 60 });
      const out = views.deep_work.apply([deep1, deep2], NOW);
      expect(out.map((t) => t.title)).toEqual(["a", "b"]);
    });

    it("waiting surfaces open tasks missing either deadline or estimate", () => {
      const incomplete = [
        makeTask({ id: "1", title: "no deadline", status: "pending" }),
        makeTask({
          id: "2",
          title: "no estimate",
          deadline: "2026-09-01T09:00:00.000Z",
          estimated_minutes: null,
          status: "in_progress",
        }),
        makeTask({
          id: "3",
          title: "complete",
          status: "completed",
          deadline: "2026-09-01T09:00:00.000Z",
          estimated_minutes: 30,
        }),
      ];
      const out = views.waiting.apply(incomplete, NOW);
      expect(out.map((t) => t.id).sort()).toEqual(["1", "2"]);
    });
  });

  describe("needs_review + recently_added", () => {
    it("needs_review picks tasks ≥ 14 days old regardless of deadline", () => {
      const fresh = makeTask({ title: "fresh", created_at: "2026-07-25T12:00:00.000Z" });
      const old = makeTask({ title: "old", created_at: "2026-07-10T12:00:00.000Z" });
      const out = views.needs_review.apply([fresh, old], NOW);
      expect(out.map((t) => t.title)).toEqual(["old"]);
    });

    it("recently_added picks tasks ≤ 2 days old", () => {
      const yesterday = makeTask({ title: "yesterday", created_at: "2026-07-27T12:00:00.000Z" });
      const weeksAgo = makeTask({ title: "weeks", created_at: "2026-07-01T12:00:00.000Z" });
      const out = views.recently_added.apply([yesterday, weeksAgo], NOW);
      expect(out.map((t) => t.title)).toEqual(["yesterday"]);
    });
  });

  describe("ai_suggested ordering via scoreTask", () => {
    it("ranks overdue high-priority first", () => {
      const overdueHigh = makeTask({
        title: "overdue high",
        deadline: "2026-07-27T09:00:00.000Z",
        priority: "high",
      });
      const futureLow = makeTask({
        title: "future low",
        deadline: "2026-08-15T09:00:00.000Z",
        priority: "low",
      });
      expect(scoreTask(overdueHigh, NOW)).toBeGreaterThan(scoreTask(futureLow, NOW));
    });

    it("ranks tasks without a deadline below same-priority tasks with one", () => {
      const withDeadline = makeTask({ title: "x", deadline: "2026-08-15T09:00:00.000Z", priority: "low" });
      const noDeadline = makeTask({ title: "y", priority: "low" });
      expect(scoreTask(withDeadline, NOW)).toBeGreaterThan(scoreTask(noDeadline, NOW));
    });

    it("deducts from long-estimated tasks of any priority", () => {
      const long = makeTask({ title: "long", priority: "high", estimated_minutes: 180 });
      const short = makeTask({ title: "short", priority: "high", estimated_minutes: 60 });
      expect(scoreTask(long, NOW)).toBeLessThan(scoreTask(short, NOW));
    });

    it("completed and archived tasks never score", () => {
      const completed = makeTask({ title: "done", status: "completed", priority: "high", deadline: "2026-07-27T09:00:00.000Z" });
      const archived = makeTask({ title: "arch", status: "archived", priority: "high", deadline: "2026-07-27T09:00:00.000Z" });
      expect(scoreTask(completed, NOW)).toBe(-Infinity);
      expect(scoreTask(archived, NOW)).toBe(-Infinity);
    });

    it("ai_suggested.apply returns at most 12 picks sorted by score descending", () => {
      const tasks = Array.from({ length: 20 }, (_, i) =>
        makeTask({
          id: `id-${i}`,
          title: `task ${i}`,
          priority: ["high", "medium", "low"][i % 3] as "high" | "medium" | "low",
          deadline: `2026-09-${(i + 1).toString().padStart(2, "0")}T09:00:00.000Z`,
        }),
      );
      const out = views.ai_suggested.apply(tasks, NOW);
      expect(out.length).toBeLessThanOrEqual(12);
      // `apply` sorts by score (with the real `now`). Verify:
      for (let i = 1; i < out.length; i += 1) {
        expect(scoreTask(out[i - 1]!, NOW)).toBeGreaterThanOrEqual(
          scoreTask(out[i]!, NOW),
        );
      }
    });

    it("ai_suggested.sort comparator is deadline-free + deterministic", () => {
      // Two tasks of equal priority with no deadlines — title tiebreaker.
      const a = makeTask({ id: "a", title: "alpha", priority: "high" });
      const b = makeTask({ id: "b", title: "beta", priority: "high" });
      expect(views.ai_suggested.sort(a, b)).toBeLessThan(0);
      expect(views.ai_suggested.sort(b, a)).toBeGreaterThan(0);
      expect(views.ai_suggested.sort(a, a)).toBe(0);
    });
  });

  describe("scoreTask determinism", () => {
    it("returns IDENTICAL output for repeated calls with the same input", () => {
      const t = makeTask({
        title: "x",
        priority: "medium",
        deadline: "2026-08-01T09:00:00.000Z",
        estimated_minutes: 30,
      });
      expect(scoreTask(t, NOW)).toBe(scoreTask(t, NOW));
    });
  });

  describe("__testables exposure", () => {
    it("exposes the views object for direct lookup", () => {
      expect(__testables.views.today.key).toBe<ViewKey>("today");
    });
    it("exposes scoreTask for unit-test fixtures", () => {
      const t = makeTask({ title: "x", deadline: "2026-07-28T09:00:00.000Z" });
      expect(__testables.scoreTask(t, NOW)).toBe(scoreTask(t, NOW));
    });
  });
});
