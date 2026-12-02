import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TodayFocusComposite } from "@/components/task/today-focus-composite";
import type { Task } from "@/lib/api/tasks";
import type { FocusRecommendation } from "@/lib/tasks/focus-recommendation";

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

function makeFocus(
  primary: Task[],
  secondary: Task[],
  hiddenCount: number,
  whyMoved: string | null,
  ladder: Task[] = [...primary, ...secondary],
): FocusRecommendation {
  return { primary, secondary, hiddenCount, whyMoved, ladder };
}

describe("<TodayFocusComposite />", () => {
  it("renders the loading state when isLoading is true", () => {
    render(<TodayFocusComposite focus={null} isLoading />);
    expect(screen.getByRole("status")).toHaveTextContent(/working out what matters today/i);
  });

  it("renders the empty state when focus is null", () => {
    render(<TodayFocusComposite focus={null} />);
    expect(screen.getByText(/orovi is warming up/i)).toBeInTheDocument();
  });

  it("renders the empty state when the ladder is empty after task load", () => {
    const focus = makeFocus([], [], 0, null, []);
    render(<TodayFocusComposite focus={focus} />);
    expect(screen.getByText(/you're clear for the day/i)).toBeInTheDocument();
  });

  it("renders the primary ladder and secondary rail + hidden count copy", () => {
    const primary = [
      makeTask({ id: "p1", title: "Finish biology essay" }),
      makeTask({ id: "p2", title: "Call mom" }),
      makeTask({ id: "p3", title: "Walk before dinner" }),
    ];
    const secondary = [
      makeTask({ id: "s1", title: "Outline next chapter" }),
      makeTask({ id: "s2", title: "Send email" }),
    ];
    const focus = makeFocus(primary, secondary, 5, "Finish biology essay is overdue — Orovi moved it to the top.");

    render(<TodayFocusComposite focus={focus} />);

    // The why-moved headline appears as the H1.
    expect(
      screen.getByRole("heading", { level: 1, name: /finish biology essay is overdue/i }),
    ).toBeInTheDocument();

    // Each primary card has an Open link (Button asChild wraps Link).
    for (const t of primary) {
      expect(
        screen.getByRole("link", { name: new RegExp(`open ${t.title}`, "i") }),
      ).toHaveAttribute("href", `/tasks/${t.id}`);
    }

    // Each secondary rail row is a Link now.
    expect(
      screen.getByRole("link", { name: /outline next chapter/i }),
    ).toHaveAttribute("href", "/tasks/s1");

    // Landmarks present + non-empty.
    expect(screen.getByLabelText(/primary focus ladder/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/secondary focus rail/i)).toBeInTheDocument();

    // Hidden count copy is rendered with the right multiplicity.
    expect(screen.getByText(/5 more tasks stay hidden/i)).toBeInTheDocument();
  });

  it("renders the singular hidden count claim", () => {
    const primary = [makeTask({ id: "p1", title: "Only one thing" })];
    const focus = makeFocus(primary, [], 1, "Only one thing is overdue — Orovi moved it to the top.");
    render(<TodayFocusComposite focus={focus} />);
    expect(screen.getByText(/1 more task stays hidden/i)).toBeInTheDocument();
  });

  it("hides the secondary rail section when there are no secondaries", () => {
    const primary = [makeTask({ id: "p1", title: "Solo task" })];
    const focus = makeFocus(primary, [], 0, null);
    render(<TodayFocusComposite focus={focus} />);
    expect(screen.queryByLabelText(/secondary focus rail/i)).toBeNull();
  });

  it("uses a defensive default headline when whyMoved is null", () => {
    const primary = [makeTask({ id: "p1", title: "Crisp task" })];
    const focus = makeFocus(primary, [], 0, null);
    render(<TodayFocusComposite focus={focus} />);
    expect(
      screen.getByRole("heading", { level: 1, name: /orovi put three things at the top for you/i }),
    ).toBeInTheDocument();
  });
});
