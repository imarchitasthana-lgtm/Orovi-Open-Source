import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CaptureInteractive from "@/app/(app)/capture/capture-interactive";
import { Wrapper } from "@/tests/wrapper";
import { createTask } from "@/lib/api/tasks";
import { createNote } from "@/lib/api/notes";
import { getJournalToday, saveJournal } from "@/lib/api/journal";

const auth = vi.hoisted(() => ({ profile_id: "owner-one" }));
vi.mock("@/components/providers/auth-provider", () => ({ useAuth: () => ({ principal: auth }) }));
vi.mock("@/lib/api/tasks", () => ({ createTask: vi.fn() }));
vi.mock("@/lib/api/notes", () => ({ createNote: vi.fn() }));
vi.mock("@/lib/api/journal", () => ({ getJournalToday: vi.fn(), saveJournal: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  auth.profile_id = "owner-one";
});

describe("Quick capture", () => {
  it("waits for confirmed task saving and prevents double submission", async () => {
    let resolve!: (value: Awaited<ReturnType<typeof createTask>>) => void;
    vi.mocked(createTask).mockReturnValue(
      new Promise((done) => {
        resolve = done;
      }),
    );
    render(
      <Wrapper>
        <CaptureInteractive />
      </Wrapper>,
    );
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Buy groceries" } });
    fireEvent.submit(screen.getByRole("form"));
    fireEvent.submit(screen.getByRole("form"));
    expect(createTask).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Saved to your account.")).not.toBeInTheDocument();
    resolve({ id: "saved-task" } as Awaited<ReturnType<typeof createTask>>);
    expect(await screen.findByText("Saved to your account.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open task" })).toHaveAttribute(
      "href",
      "/tasks/saved-task",
    );
    expect(screen.getByRole("textbox")).toHaveValue("");
  });
  it("keeps the draft when a write has an uncertain outcome", async () => {
    vi.mocked(createTask).mockRejectedValue(new Error("Connection lost"));
    render(
      <Wrapper>
        <CaptureInteractive />
      </Wrapper>,
    );
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Keep this task" } });
    fireEvent.submit(screen.getByRole("form"));
    expect(await screen.findByRole("alert")).toHaveTextContent("couldn't confirm");
    expect(screen.getByRole("textbox")).toHaveValue("Keep this task");
    expect(sessionStorage.getItem("orovi:capture-draft:owner-one")).toContain("Keep this task");
  });
  it("saves a note to notes instead of classifying it as a task", async () => {
    vi.mocked(createNote).mockResolvedValue({ id: "saved-note" } as Awaited<
      ReturnType<typeof createNote>
    >);
    render(
      <Wrapper>
        <CaptureInteractive />
      </Wrapper>,
    );
    fireEvent.click(screen.getByRole("radio", { name: "note" }));
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "An idea\nWith context" } });
    fireEvent.submit(screen.getByRole("form"));
    expect(await screen.findByRole("link", { name: "Open note" })).toHaveAttribute(
      "href",
      "/notes/saved-note",
    );
    expect(createNote).toHaveBeenCalledWith("An idea", "An idea\nWith context");
    expect(createTask).not.toHaveBeenCalled();
  });
  it("appends a journal capture using the current revision", async () => {
    vi.mocked(getJournalToday).mockResolvedValue({
      id: "today",
      content: "Existing words",
      content_format: "plain",
      revision_id: 4,
    } as Awaited<ReturnType<typeof getJournalToday>>);
    vi.mocked(saveJournal).mockResolvedValue({} as Awaited<ReturnType<typeof saveJournal>>);
    render(
      <Wrapper>
        <CaptureInteractive />
      </Wrapper>,
    );
    fireEvent.click(screen.getByRole("radio", { name: "journal" }));
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "New reflection" } });
    fireEvent.submit(screen.getByRole("form"));
    await screen.findByText("Saved to your account.");
    expect(saveJournal).toHaveBeenCalledWith("today", {
      content: "Existing words\n\nNew reflection",
      content_format: "plain",
      revision_id: 4,
    });
  });
  it("restores a tab draft and does not move it to another account", async () => {
    sessionStorage.setItem(
      "orovi:capture-draft:owner-one",
      JSON.stringify({ kind: "note", text: "Private idea" }),
    );
    const view = render(
      <Wrapper>
        <CaptureInteractive />
      </Wrapper>,
    );
    await waitFor(() => expect(screen.getByRole("textbox")).toHaveValue("Private idea"));
    auth.profile_id = "owner-two";
    view.rerender(
      <Wrapper>
        <CaptureInteractive />
      </Wrapper>,
    );
    await waitFor(() => expect(screen.getByRole("textbox")).toHaveValue(""));
    expect(sessionStorage.getItem("orovi:capture-draft:owner-two")).toBeNull();
  });
});
