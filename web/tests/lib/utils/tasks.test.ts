import { describe, expect, it } from "vitest";

import type { Task } from "@/lib/api/tasks";
import {
  applyTaskFilters,
  filterTasks,
  formatTaskMetadata,
  sortTasks,
  toLocalDateTimeInput,
} from "@/lib/utils/tasks";

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: "550e8400-e29b-41d4-a716-446655440000",
    household_id: "550e8400-e29b-41d4-a716-446655440001",
    owner_id: "550e8400-e29b-41d4-a716-446655440002",
    created_by_id: "550e8400-e29b-41d4-a716-446655440002",
    assigned_to_id: "550e8400-e29b-41d4-a716-446655440002",
    title: "Sample task",
    description: null,
    task_type: "personal",
    priority: "medium",
    status: "pending",
    deadline: null,
    estimated_minutes: null,
    progress_percent: 0,
    recurrence_freq: "none",
    completed_at: null,
    subtasks: [],
    ...overrides,
  };
}

describe("formatTaskMetadata", () => {
  it("returns null when no metadata exists", () => {
    const task = makeTask();
    expect(formatTaskMetadata(task)).toBeNull();
  });

  it("includes progress, estimate, and deadline", () => {
    const task = makeTask({
      progress_percent: 50,
      estimated_minutes: 30,
      deadline: "2026-12-25T10:00:00Z",
    });
    const metadata = formatTaskMetadata(task);
    expect(metadata).toContain("50% done");
    expect(metadata).toContain("30 min");
    expect(metadata).toContain("Dec 25, 2026");
  });
});

describe("filterTasks", () => {
  const tasks = [
    makeTask({ id: "1", title: "Alpha", status: "in_progress", priority: "high" }),
    makeTask({ id: "2", title: "Beta", status: "completed", priority: "low" }),
    makeTask({
      id: "3",
      title: "Gamma",
      description: "planning",
      status: "pending",
      priority: "medium",
    }),
  ];

  it("filters by query in title", () => {
    const result = filterTasks(tasks, {
      query: "alpha",
      status: "all",
      priority: "all",
      sort: "title",
    });
    expect(result).toHaveLength(1);
    expect(result[0]?.title).toBe("Alpha");
  });

  it("filters by query in description", () => {
    const result = filterTasks(tasks, {
      query: "planning",
      status: "all",
      priority: "all",
      sort: "title",
    });
    expect(result).toHaveLength(1);
    expect(result[0]?.title).toBe("Gamma");
  });

  it("filters by status", () => {
    const result = filterTasks(tasks, {
      query: "",
      status: "completed",
      priority: "all",
      sort: "title",
    });
    expect(result).toHaveLength(1);
    expect(result[0]?.title).toBe("Beta");
  });

  it("filters by open status", () => {
    const result = filterTasks(tasks, {
      query: "",
      status: "open",
      priority: "all",
      sort: "title",
    });
    expect(result.map((t) => t.title)).toEqual(["Alpha", "Gamma"]);
  });

  it("filters by priority", () => {
    const result = filterTasks(tasks, {
      query: "",
      status: "all",
      priority: "high",
      sort: "title",
    });
    expect(result).toHaveLength(1);
    expect(result[0]?.title).toBe("Alpha");
  });
});

describe("sortTasks", () => {
  const tasks = [
    makeTask({ id: "1", title: "Zebra", priority: "low", deadline: "2026-12-01T00:00:00Z" }),
    makeTask({ id: "2", title: "Apple", priority: "high", deadline: "2026-12-10T00:00:00Z" }),
    makeTask({ id: "3", title: "Mango", priority: "medium", deadline: null }),
  ];

  it("sorts by priority high → low", () => {
    const result = sortTasks(tasks, "priority");
    expect(result.map((t) => t.title)).toEqual(["Apple", "Mango", "Zebra"]);
  });

  it("sorts by deadline soonest first", () => {
    const result = sortTasks(tasks, "due_asc");
    expect(result.map((t) => t.title)).toEqual(["Zebra", "Apple", "Mango"]);
  });

  it("sorts by title", () => {
    const result = sortTasks(tasks, "title");
    expect(result.map((t) => t.title)).toEqual(["Apple", "Mango", "Zebra"]);
  });
});

describe("applyTaskFilters", () => {
  it("filters then sorts", () => {
    const tasks = [
      makeTask({ id: "1", title: "Alpha", priority: "low" }),
      makeTask({ id: "2", title: "Beta", priority: "high" }),
    ];
    const result = applyTaskFilters(tasks, {
      query: "",
      status: "all",
      priority: "all",
      sort: "priority",
    });
    expect(result.map((t) => t.title)).toEqual(["Beta", "Alpha"]);
  });
});

it("sorts by creation timestamps rather than UUIDs", () => {
  const older = makeTask({ id: "z", created_at: "2026-09-01T12:00:00Z" });
  const newer = makeTask({ id: "a", created_at: "2026-10-01T12:00:00Z" });
  expect(sortTasks([older, newer], "created_newest").map((task) => task.id)).toEqual(["a", "z"]);
});

it("preserves local deadline values through an edit round trip", () => {
  const local = new Date(2026, 9, 3, 14, 30);
  expect(toLocalDateTimeInput(local.toISOString())).toBe("2026-10-03T14:30");
  expect(toLocalDateTimeInput("invalid")).toBe("");
});
