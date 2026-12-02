import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
const { remove, success, error } = vi.hoisted(() => ({
  remove: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));
vi.mock("@/lib/api/privacy", () => ({ deleteCategory: remove }));
vi.mock("@/components/ui/toast-helpers", () => ({ toast: { success, error } }));
import { DeleteDataSection } from "@/app/(app)/settings/trust/components/delete-data-section";
function openDeletion() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <DeleteDataSection />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getAllByRole("button", { name: "Delete" })[0]!);
}
beforeEach(() => vi.resetAllMocks());
describe("privacy deletion", () => {
  it("requires confirmation and waits for backend completion before claiming success", async () => {
    let complete!: () => void;
    remove.mockReturnValue(
      new Promise<void>((resolve) => {
        complete = resolve;
      }),
    );
    openDeletion();
    expect(screen.getByRole("button", { name: "Delete workspace data" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/Type DELETE/), { target: { value: "DELETE" } });
    fireEvent.click(screen.getByRole("button", { name: "Delete workspace data" }));
    expect(remove).toHaveBeenCalledWith("memories");
    expect(success).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Deleting…" })).toBeDisabled();
    complete();
    await waitFor(() => expect(success).toHaveBeenCalledTimes(1));
  });
  it("keeps the dialog and reports uncertainty when deletion fails", async () => {
    remove.mockRejectedValue(new Error("offline"));
    openDeletion();
    fireEvent.change(screen.getByLabelText(/Type DELETE/), { target: { value: "DELETE" } });
    fireEvent.click(screen.getByRole("button", { name: "Delete workspace data" }));
    await waitFor(() => expect(error).toHaveBeenCalledTimes(1));
    expect(success).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
  it("offers full account closure as an email request, without claiming account deletion", () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <DeleteDataSection />
      </QueryClientProvider>,
    );
    expect(
      screen.getByRole("link", { name: "Message Orovi to delete my account" }),
    ).toHaveAttribute(
      "href",
      "mailto:orovilife@gmail.com?subject=Orovi%20account%20closure%20request",
    );
    expect(screen.queryByRole("button", { name: "Delete account" })).not.toBeInTheDocument();
    expect(remove).not.toHaveBeenCalled();
  });
});
