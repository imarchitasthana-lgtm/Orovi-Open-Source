import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ImportTasksPage from "@/app/(app)/tasks/import/page";
import { createTask } from "@/lib/api/tasks";
import { Wrapper } from "@/tests/wrapper";

vi.mock("@/lib/api/tasks", () => ({ createTask: vi.fn() }));

describe("task import confirmation", () => {
  it("stops on an uncertain save and resumes without replaying saved or uncertain rows", async () => {
    vi.mocked(createTask)
      .mockResolvedValueOnce({ id: "first" } as Awaited<ReturnType<typeof createTask>>)
      .mockRejectedValueOnce(new Error("Lost connection"))
      .mockResolvedValueOnce({ id: "third" } as Awaited<ReturnType<typeof createTask>>);
    render(<Wrapper><ImportTasksPage /></Wrapper>);
    const file = new File(["First\nSecond\nThird"], "tasks.txt", { type: "text/plain" });
    Object.defineProperty(file, "text", { value: async () => "First\nSecond\nThird" });
    fireEvent.change(screen.getByLabelText("Task file"), { target: { files: [file] } });
    fireEvent.click(await screen.findByRole("button", { name: "Import 3 tasks" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Second");
    expect(createTask).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole("button", { name: "Import 1 remaining tasks" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("2 confirmed saved"));
    expect(vi.mocked(createTask).mock.calls.map(([task]) => task.title)).toEqual(["First", "Second", "Third"]);
  });
});
