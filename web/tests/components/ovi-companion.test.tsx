import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Wrapper } from "../wrapper";
const mocks = vi.hoisted(() => ({
  principal: { profile_id: "person-a" } as { profile_id: string } | null,
  send: vi.fn(), cancel: vi.fn(), getPersonalAI: vi.fn(),
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/weekly" }));
vi.mock("@/components/providers/auth-provider", () => ({ useAuth: () => ({ principal: mocks.principal }) }));
vi.mock("@/hooks/use-ai-chat", () => ({ useChatStream: () => ({ send: mocks.send, cancel: mocks.cancel, isStreaming: false, isCancelled: false, streamedText: "", error: null }) }));
vi.mock("@/lib/api/personal-ai", () => ({ getPersonalAI: mocks.getPersonalAI }));
import { OviCompanion, ShowCompanionButton } from "@/components/companion/ovi-companion";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.principal = { profile_id: "person-a" };
  mocks.getPersonalAI.mockResolvedValue({ available: true, configured: true, enabled: true, provider: "nvidia", model: "test-model" });
  mocks.send.mockResolvedValue({ conversation_id: "conversation-a", message: { content: "Choose one small outcome for the week." } });
});

describe("Ovi companion", () => {
  it("opens guides without sending a prompt, and links to real app destinations", async () => {
    render(<OviCompanion />, { wrapper: Wrapper });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Open Ovi, your Orovi guide" }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Make room this week/ })).toHaveAttribute("href", "/weekly");
    expect(screen.getByRole("link", { name: /Make room this week/ })).toHaveAttribute("aria-current", "page");
    expect(mocks.send).not.toHaveBeenCalled();
  });
  it("uses the existing chat route only after explicit send, with chosen-provider disclosure", async () => {
    render(<OviCompanion />, { wrapper: Wrapper });
    fireEvent.click(screen.getByRole("button", { name: "Open Ovi, your Orovi guide" }));
    fireEvent.click(await screen.findByRole("button", { name: "Talk it through" }));
    expect(await screen.findByText(/Using your nvidia provider/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Help me choose one small step" }));
    expect(mocks.send).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Send message to Ovi" }));
    await screen.findByText("Choose one small outcome for the week.");
    expect(mocks.send).toHaveBeenCalledTimes(1);
    expect(mocks.send).toHaveBeenCalledWith({ user_message: expect.stringContaining("Help me choose one manageable next step.") });
  });
  it("can hide and restore the guide for this visit", async () => {
    render(<><OviCompanion /><ShowCompanionButton /></>, { wrapper: Wrapper });
    fireEvent.click(screen.getByRole("button", { name: "Open Ovi, your Orovi guide" }));
    fireEvent.click(await screen.findByRole("button", { name: "Hide for this visit" }));
    expect(screen.queryByRole("button", { name: "Open Ovi, your Orovi guide" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show Ovi companion" }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });
  it("does not appear for a signed-out user", () => {
    mocks.principal = null;
    render(<OviCompanion />, { wrapper: Wrapper });
    expect(screen.queryByRole("button", { name: "Open Ovi, your Orovi guide" })).not.toBeInTheDocument();
    expect(mocks.getPersonalAI).not.toHaveBeenCalled();
  });
  it("clears in-memory conversation when the account changes", async () => {
    const view = render(<OviCompanion />, { wrapper: Wrapper });
    fireEvent.click(screen.getByRole("button", { name: "Open Ovi, your Orovi guide" }));
    fireEvent.click(await screen.findByRole("button", { name: "Talk it through" }));
    await screen.findByText(/Using your nvidia provider/);
    fireEvent.change(screen.getByRole("textbox", { name: "Message Ovi" }), { target: { value: "Private test question" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message to Ovi" }));
    await screen.findByText("Choose one small outcome for the week.");
    mocks.principal = { profile_id: "person-b" };
    view.rerender(<OviCompanion />);
    await waitFor(() => expect(screen.queryByText("Private test question")).not.toBeInTheDocument());
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
