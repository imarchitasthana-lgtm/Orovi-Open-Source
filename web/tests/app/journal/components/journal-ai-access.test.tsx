import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Wrapper } from "@/tests/wrapper";
const { get, update } = vi.hoisted(() => ({ get: vi.fn(), update: vi.fn() }));
vi.mock("@/lib/api/privacy", () => ({ getPrivacyPreferences: get, updatePrivacyPreferences: update }));
import { JournalAIAccess } from "@/app/(app)/journal/components/journal-ai-access";
const prefs = { remember_journal_entries: true, ai_memory_enabled: true, privacy_mode: "standard" };
beforeEach(() => { vi.resetAllMocks(); get.mockResolvedValue(prefs); });
afterEach(cleanup);
describe("journal AI access", () => {
  it("saves the durable journal opt-out", async () => {
    update.mockResolvedValue({ ...prefs, remember_journal_entries: false });
    render(<Wrapper><JournalAIAccess /></Wrapper>);
    const toggle = await screen.findByRole("checkbox", { name: "Allow AI to use my journals" });
    expect(toggle).toBeChecked();
    fireEvent.click(toggle);
    await waitFor(() => expect(toggle).not.toBeChecked());
    expect(update).toHaveBeenCalledWith({ remember_journal_entries: false });
    expect(screen.getByText("AI journal access is off.")).toBeInTheDocument();
  });
  it("keeps the prior setting and shows a failed save", async () => {
    update.mockRejectedValue(new Error("offline"));
    render(<Wrapper><JournalAIAccess /></Wrapper>);
    const toggle = await screen.findByRole("checkbox");
    fireEvent.click(toggle);
    expect(await screen.findByRole("alert")).toHaveTextContent("previous setting still applies");
    expect(toggle).toBeChecked();
  });
  it("shows a retry instead of an enabled toggle when loading fails", async () => {
    get.mockRejectedValue(new Error("offline"));
    render(<Wrapper><JournalAIAccess /></Wrapper>);
    expect(await screen.findByRole("alert")).toHaveTextContent("could not be loaded");
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });
});
