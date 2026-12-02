import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import NoteEditor from "@/app/(app)/notes/[id]/note-editor";
import { Wrapper } from "@/tests/wrapper";
import { getNote, updateNote } from "@/lib/api/notes";
import { ApiError } from "@/lib/api/errors";
vi.mock("@/lib/api/notes", () => ({ getNote: vi.fn(), updateNote: vi.fn() }));
const note = {
  id: "note-one",
  title: "Title",
  content: "Saved words",
  revision: 2,
  created_at: "2026-09-30",
  updated_at: "2026-09-30",
};
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getNote).mockResolvedValue(note);
});

it("retains edits on a revision conflict and prevents a silent overwrite", async () => {
  vi.mocked(updateNote).mockRejectedValue(
    new ApiError({ status: 409, code: "http_error", category: "CLIENT", message: "Changed" }),
  );
  render(
    <Wrapper>
      <NoteEditor id="note-one" />
    </Wrapper>,
  );
  const editor = await screen.findByRole("textbox", { name: "Note" });
  fireEvent.change(editor, { target: { value: "My unsaved words" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await screen.findByText(/changed on another device/);
  expect(editor).toHaveValue("My unsaved words");
  expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  expect(updateNote).toHaveBeenCalledWith("note-one", "Title", "My unsaved words", 2);
});

it("shows unsaved and saved state using the confirmed revision", async () => {
  vi.mocked(updateNote).mockResolvedValue({ ...note, content: "New words", revision: 3 });
  render(
    <Wrapper>
      <NoteEditor id="note-one" />
    </Wrapper>,
  );
  fireEvent.change(await screen.findByRole("textbox", { name: "Note" }), {
    target: { value: "New words" },
  });
  expect(screen.getByRole("status")).toHaveTextContent("Unsaved changes");
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() =>
    expect(screen.getByRole("status")).toHaveTextContent("Saved to your account"),
  );
});
