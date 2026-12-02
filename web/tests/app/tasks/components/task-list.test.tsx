import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TaskList } from "@/app/(app)/tasks/components/task-list";
import type { Task } from "@/lib/api/tasks";

function makeTask(over: Partial<Task> = {}): Task {
  return {
    id: "00000000-0000-0000-0000-000000000001",
    household_id: "00000000-0000-0000-0000-000000000002",
    owner_id: "00000000-0000-0000-0000-000000000003",
    created_by_id: "00000000-0000-0000-0000-000000000003",
    assigned_to_id: "00000000-0000-0000-0000-000000000003",
    title: "Default task",
    description: null,
    task_type: "general",
    priority: "medium",
    status: "pending",
    deadline: null,
    estimated_minutes: null,
    progress_percent: 0,
    recurrence_freq: "none",
    created_at: null,
    completed_at: null,
    subtasks: [],
    ...over,
  };
}

const TASKS: Task[] = [
  makeTask({ id: "1", title: "First thing" }),
  makeTask({ id: "2", title: "Second thing" }),
  makeTask({ id: "3", title: "Third thing" }),
];

describe("<TaskList />", () => {
  it("renders a default row per task when no renderItem is supplied", () => {
    render(<TaskList tasks={TASKS} isLoading={false} error={null} />);
    const list = screen.getByRole("list", { name: /tasks/i });
    const items = screen.getAllByRole("listitem");
    expect(list).toBeInTheDocument();
    expect(items).toHaveLength(3);
    // Each rendered row links to the corresponding detail page.
    for (const t of TASKS) {
      expect(
        screen.getByRole("link", { name: new RegExp(t.title, "i") }),
      ).toHaveAttribute("href", `/tasks/${t.id}`);
    }
  });

  it("uses a custom renderItem when supplied and preserves one <li> per task", () => {
    // Caller returns a <li>-shaped node that carries per-row context
    // (this mirrors the /tasks page wiring with focusReason).
    render(
      <TaskList
        tasks={TASKS}
        isLoading={false}
        error={null}
        renderItem={(task) => (
          <li data-task-id={task.id} key={task.id}>
            <span>{task.title}</span>
          </li>
        )}
      />,
    );

    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(3);
    // The custom attribute proves the caller's payload made it to DOM.
    for (const t of TASKS) {
      expect(screen.getByText(t.title).parentElement).toHaveAttribute(
        "data-task-id",
        t.id,
      );
    }
  });

  it("does not double-wrap a renderItem that already returns a <li>", () => {
    // Belt-and-braces: capture the rendered HTML and assert there are
    // no nested <li> elements. If a future refactor accidentally
    // re-adds an outer <li> in TaskList, this test fires.
    const { container } = render(
      <TaskList
        tasks={TASKS}
        isLoading={false}
        error={null}
        renderItem={(task) => <li key={task.id}>{task.title}</li>}
      />,
    );

    const ul = container.querySelector("ul[aria-label='Tasks']");
    expect(ul).not.toBeNull();
    const topLevelLis = ul?.querySelectorAll(":scope > li") ?? [];
    expect(topLevelLis).toHaveLength(TASKS.length);
    for (const li of Array.from(topLevelLis)) {
      expect(li.querySelector("li")).toBeNull();
    }
  });

  it("keeps the empty, loading, and error branches untouched when renderItem is set", () => {
    const { rerender } = render(
      <TaskList
        tasks={[]}
        isLoading
        error={null}
        renderItem={(task) => <li key={task.id}>{task.title}</li>}
      />,
    );
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);

    const err = new Error("boom");
    rerender(
      <TaskList
        tasks={[]}
        isLoading={false}
        error={err}
        renderItem={(task) => <li key={task.id}>{task.title}</li>}
      />,
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();

    rerender(
      <TaskList
        tasks={[]}
        isLoading={false}
        error={null}
        renderItem={(task) => <li key={task.id}>{task.title}</li>}
      />,
    );
    expect(screen.getByText(/no tasks yet/i)).toBeInTheDocument();
    // Custom renderer never invoked in the empty branch.
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });
});
