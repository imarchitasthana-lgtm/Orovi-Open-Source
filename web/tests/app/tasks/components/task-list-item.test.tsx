import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import { TaskListItem } from "@/app/(app)/tasks/components/task-list-item";
import type { Task } from "@/lib/api/tasks";

const mockTask: Task = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  household_id: "550e8400-e29b-41d4-a716-446655440001",
  owner_id: "550e8400-e29b-41d4-a716-446655440002",
  created_by_id: "550e8400-e29b-41d4-a716-446655440002",
  assigned_to_id: "550e8400-e29b-41d4-a716-446655440002",
  title: "Plan weekly review",
  description: null,
  task_type: "personal",
  priority: "high",
  status: "in_progress",
  deadline: null,
  estimated_minutes: 30,
  progress_percent: 25,
  recurrence_freq: "none",
  completed_at: null,
  subtasks: [],
};

describe("TaskListItem", () => {
  it("renders the task title and priority", () => {
    render(<TaskListItem task={mockTask} />);
    expect(screen.getByText("Plan weekly review")).toBeInTheDocument();
    expect(screen.getByText("High")).toBeInTheDocument();
    expect(screen.getByText("In progress")).toBeInTheDocument();
  });

  it("links to the task detail page", () => {
    render(<TaskListItem task={mockTask} />);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/tasks/550e8400-e29b-41d4-a716-446655440000");
  });

  it("renders an energy chip when energy can be inferred", () => {
    const task = { ...mockTask, estimated_minutes: 10 };
    render(<TaskListItem task={task} />);
    // 10 minutes ⇒ quick_win (estimate under 25 minutes). Title
    // "Plan weekly review" carries no extra keyword, so the
    // estimate-only signal resolves the classification.
    expect(screen.getByLabelText("Quick win")).toBeInTheDocument();
  });

  it("hides the energy chip for completed tasks", () => {
    const task = { ...mockTask, status: "completed" as const, estimated_minutes: 10 };
    render(<TaskListItem task={task} />);
    expect(screen.queryByLabelText("Quick win")).toBeNull();
  });

  it("renders the subtasks count badge when subtasks exist", () => {
    const task = {
      ...mockTask,
      subtasks: [
        { id: "sub-1", title: "Outline", is_completed: true, sort_order: 0 },
        { id: "sub-2", title: "Draft", is_completed: false, sort_order: 1 },
      ],
    };
    render(<TaskListItem task={task} />);
    expect(screen.getByLabelText("1 of 2 subtasks complete")).toBeInTheDocument();
  });

  it("renders the focus reason annotation when supplied", () => {
    render(
      <TaskListItem
        task={mockTask}
        focusReason="Plan weekly review is overdue — Orovi moved it to the top."
      />,
    );
    expect(screen.getByTestId("focus-reason")).toHaveTextContent(/plan weekly review is overdue/i);
    // The link's aria-label folds the focus reason in for screen readers.
    const link = screen.getByRole("link");
    expect(link.getAttribute("aria-label")).toMatch(/orovi moved it to the top/i);
  });

  it("omits focus reason annotation when not supplied", () => {
    render(<TaskListItem task={mockTask} />);
    expect(screen.queryByTestId("focus-reason")).toBeNull();
  });
});
