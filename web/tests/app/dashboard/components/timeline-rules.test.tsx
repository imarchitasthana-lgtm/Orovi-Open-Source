import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import { ActiveAreas, __testables as areasTestables } from "@/app/(app)/dashboard/components/active-areas";
import {
  RecentActivityTimeline,
  __testables as timelineTestables,
} from "@/app/(app)/dashboard/components/recent-activity-timeline";
import { __testables as focusTestables } from "@/app/(app)/dashboard/components/today-focus";
import type { Book } from "@/lib/api/reading";
import type { Task } from "@/lib/api/tasks";

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

function task(overrides: Partial<Task> = {}): Task {
  return {
    id: "550e8400-e29b-41d4-a716-446655440000",
    household_id: "550e8400-e29b-41d4-a716-446655440001",
    owner_id: "550e8400-e29b-41d4-a716-446655440002",
    created_by_id: "550e8400-e29b-41d4-a716-446655440002",
    assigned_to_id: "550e8400-e29b-41d4-a716-446655440002",
    title: "T",
    description: null,
    task_type: "personal",
    priority: "medium",
    status: "pending",
    deadline: null,
    estimated_minutes: 30,
    progress_percent: 0,
    recurrence_freq: "none",
    completed_at: null,
    subtasks: [],
    ...overrides,
  };
}

function book(overrides: Partial<Book> = {}): Book {
  return {
    id: "550e8400-e29b-41d4-a716-446655440000",
    household_id: "550e8400-e29b-41d4-a716-446655440001",
    profile_id: "550e8400-e29b-41d4-a716-446655440002",
    title: "Atomic Habits",
    author: "James Clear",
    description: null,
    cover_url: null,
    status: "currently_reading",
    format: "paperback",
    total_pages: 320,
    current_page: 145,
    started_at: "2026-07-01T10:00:00Z",
    finished_at: null,
    last_opened_at: "2026-07-27T08:30:00Z",
    estimated_time_remaining_minutes: 180,
    tags: ["productivity"],
    metadata: null,
    created_at: "2026-07-27T08:30:00Z",
    updated_at: "2026-07-27T08:30:00Z",
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Today Focus selection rules
// ---------------------------------------------------------------------------

describe("Today Focus selection rules", () => {
  it("filters out completed and archived tasks", () => {
    const list = focusTestables.focusTasks([
      task({ id: "1", status: "completed", completed_at: "2026-07-27T08:00:00Z" }),
      task({ id: "2", status: "pending", priority: "high" }),
    ]);
    expect(list.map((t) => t.id)).toEqual(["2"]);
  });

  it("sorts by priority then by deadline asc", () => {
    const list = focusTestables.focusTasks([
      task({ id: "1", priority: "low", deadline: "2030-01-01T00:00:00Z" }),
      task({ id: "2", priority: "high", deadline: "2099-01-01T00:00:00Z" }),
      task({ id: "3", priority: "high", deadline: "2026-12-01T00:00:00Z" }),
      task({ id: "4", priority: "medium", deadline: null }),
    ]);
    expect(list.slice(0, 3).map((t) => t.id)).toEqual(["3", "2", "4"]);
  });

  it("caps the list at 3", () => {
    const list = focusTestables.focusTasks(
      Array.from({ length: 5 }, (_, i) =>
        task({
          id: String(i),
          priority: ["low", "medium", "high"][i % 3] as Task["priority"],
        }),
      ),
    );
    expect(list).toHaveLength(3);
  });
});

// ---------------------------------------------------------------------------
// Active Areas aggregation
// ---------------------------------------------------------------------------

describe("Active Areas aggregation", () => {
  it("summarizes by task_type and sorts by total desc", () => {
    const rows = areasTestables.summarizeAreas([
      task({ id: "a", task_type: "study" }),
      task({ id: "b", task_type: "study" }),
      task({ id: "c", task_type: "work", status: "completed" }),
      task({ id: "d", task_type: "personal" }),
    ]);
    expect(rows[0]?.id).toBe("study");
    expect(rows[1]?.id).toBe("work");
  });

  it("caps the area list at 5", () => {
    const rows = areasTestables.summarizeAreas(
      Array.from({ length: 8 }, (_, i) =>
        task({ id: String(i), task_type: `type-${i}` }),
      ),
    );
    expect(rows).toHaveLength(5);
  });
});

// ---------------------------------------------------------------------------
// buildTimeline
// ---------------------------------------------------------------------------

describe("buildTimeline", () => {
  it("filters out non-completed tasks", () => {
    const now = new Date("2026-07-28T12:00:00Z");
    const entries = timelineTestables.buildTimeline(
      [
        task({
          id: "1",
          status: "completed",
          completed_at: "2026-07-27T08:00:00Z",
          title: "Closed yesterday",
        }),
        task({ id: "2", status: "in_progress", completed_at: null }),
      ],
      [],
      [],
      now,
    );
    expect(entries.map((e) => e.id)).toEqual(["task-1"]);
  });

  it("caps output to 6 entries", () => {
    const now = new Date("2026-07-28T12:00:00Z");
    const completedTasks = Array.from({ length: 8 }, (_, i) =>
      task({
        id: String(i),
        status: "completed",
        completed_at: new Date(now.getTime() - i * 60 * 60 * 1000).toISOString(),
        title: `Closed ${i}`,
      }),
    );
    const entries = timelineTestables.buildTimeline(completedTasks, [], [], now);
    expect(entries).toHaveLength(6);
  });

  it("includes recent books opened within 7 days", () => {
    const now = new Date("2026-07-28T12:00:00Z");
    const entries = timelineTestables.buildTimeline(
      [],
      [],
      [
        book({ last_opened_at: "2026-07-25T08:00:00Z" }),
        book({ id: "old", last_opened_at: "2026-05-01T08:00:00Z" }),
      ],
      now,
    );
    expect(entries).toHaveLength(1);
    expect(entries[0]?.domain).toBe("reading");
  });

  it("renders a cold-start copy when there is nothing to show", () => {
    const now = new Date("2026-07-28T12:00:00Z");
    render(
      <RecentActivityTimeline
        tasks={[]}
        journalRecent={[]}
        books={[]}
        isLoading={false}
        now={now}
      />,
    );
    expect(screen.getByText("Your story starts today.")).toBeInTheDocument();
  });
});
