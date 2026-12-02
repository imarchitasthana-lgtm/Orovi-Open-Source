import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import { SmartMetrics, computeMetrics } from "@/app/(app)/dashboard/components/smart-metrics";
import type { JournalEntry } from "@/lib/api/journal";
import type { Task } from "@/lib/api/tasks";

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

function journal(overrides: Partial<JournalEntry> = {}): JournalEntry {
  return {
    id: "550e8400-e29b-41d4-a716-446655440099",
    profile_id: "550e8400-e29b-41d4-a716-446655440001",
    entry_date: "2026-07-28",
    content: "Today's reflection.",
    content_format: "markdown",
    revision_id: 1,
    tags: null,
    entry_metadata: null,
    extraction_status: "completed",
    extraction_run_at: null,
    created_at: "2026-07-28T08:00:00Z",
    updated_at: "2026-07-28T08:00:00Z",
    ...overrides,
  };
}

describe("computeMetrics", () => {
  it("counts priorities open and completed-this-week", () => {
    const now = new Date("2026-07-28T12:00:00Z");
    const metrics = computeMetrics(
      [
        task({ id: "1", status: "pending" }),
        task({ id: "2", status: "in_progress" }),
        task({
          id: "3",
          status: "completed",
          completed_at: "2026-07-26T10:00:00Z",
        }),
      ],
      [],
      undefined,
      [],
      now,
    );
    expect(metrics.prioritiesOpen).toBe(2);
    expect(metrics.completedThisWeek).toBe(1);
    expect(metrics.taskSparkline).toHaveLength(7);
  });

  it("reports no reflection days for empty entries", () => {
    const metrics = computeMetrics([], [], journal({ content: "" }), []);
    expect(metrics.reflectionDays).toBe(0);
  });

  it("renders the section with the correct aria-label", () => {
    render(<SmartMetrics tasks={[]} journalToday={undefined} journalRecent={[]} books={[]} />);
    expect(screen.getByTestId("smart-metrics")).toBeInTheDocument();
    // Region role via `<section aria-label>` keeps screen-readers in sync.
    expect(screen.getByRole("region", { name: "Smart metrics" })).toBeInTheDocument();
    // Each metric shows its eyebrow label.
    expect(screen.getByText("Priorities open")).toBeInTheDocument();
    expect(screen.getByText("Reflection days")).toBeInTheDocument();
    expect(screen.queryByText("Focus consistency")).not.toBeInTheDocument();
    expect(screen.queryByText("Reading pages")).not.toBeInTheDocument();
    expect(screen.queryByText("flat")).not.toBeInTheDocument();
  });
});

describe("recorded activity only", () => {
  it("does not inflate one reflection into a seven-day streak or count empty drafts", () => {
    const metrics = computeMetrics(
      [],
      [journal({ content: "" }), journal()],
      journal(),
      [],
      new Date("2026-07-28T12:00:00Z"),
    );
    expect(metrics.reflectionDays).toBe(1);
    expect(metrics.journalSparkline).toEqual([0, 0, 0, 0, 0, 0, 1]);
  });
  it("charts actual completion dates and excludes future or old completions", () => {
    const metrics = computeMetrics(
      [
        task({ status: "completed", completed_at: "2026-07-26T10:00:00Z" }),
        task({ status: "completed", completed_at: "2026-08-01T10:00:00Z" }),
        task({ status: "completed", completed_at: "2026-07-01T10:00:00Z" }),
      ],
      [],
      undefined,
      [],
      new Date("2026-07-28T12:00:00Z"),
    );
    expect(metrics.completedThisWeek).toBe(1);
    expect(metrics.taskSparkline).toEqual([0, 0, 0, 0, 1, 0, 0]);
  });
  it("does not show zero counts while data is still unavailable", () => {
    render(
      <SmartMetrics
        tasks={undefined}
        journalRecent={undefined}
        journalToday={undefined}
        books={undefined}
      />,
    );
    expect(screen.getByLabelText("Loading recorded metrics")).toBeInTheDocument();
    expect(screen.queryByText("Priorities open")).not.toBeInTheDocument();
  });
});
