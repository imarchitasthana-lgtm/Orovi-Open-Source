import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TaskChecklist } from "@/app/(app)/tasks/components/task-checklist";
import { apiCall } from "@/lib/api/client";
import type { Task } from "@/lib/api/tasks";
vi.mock("@/lib/api/client", () => ({ apiCall: vi.fn() }));
vi.mock("@/components/ui/toast-helpers", () => ({ toast: { error: vi.fn() } }));
const task = {
  id: "parent",
  subtasks: [{ id: "child", title: "Read notes", is_completed: false, sort_order: 0 }],
} as Task;
const setup = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}
    >
      <TaskChecklist task={task} />
    </QueryClientProvider>,
  );

describe("TaskChecklist", () => {
  it("saves a completion through the parent-scoped endpoint", async () => {
    vi.mocked(apiCall).mockResolvedValue(task);
    setup();
    await userEvent.click(screen.getByRole("checkbox", { name: "Read notes" }));
    await waitFor(() =>
      expect(apiCall).toHaveBeenCalledWith(
        expect.objectContaining({
          path: "/api/v1/tasks/parent/subtasks/child",
          method: "PATCH",
          body: { is_completed: true },
        }),
      ),
    );
  });
  it("adds a trimmed step and clears its input after saving", async () => {
    vi.mocked(apiCall).mockResolvedValue(task);
    setup();
    await userEvent.type(screen.getByLabelText("New step"), "  Draft outline  ");
    await userEvent.click(screen.getByRole("button", { name: "Add step" }));
    await waitFor(() =>
      expect(apiCall).toHaveBeenCalledWith(
        expect.objectContaining({ method: "POST", body: { title: "Draft outline" } }),
      ),
    );
    await waitFor(() => expect(screen.getByLabelText("New step")).toHaveValue(""));
  });
});
