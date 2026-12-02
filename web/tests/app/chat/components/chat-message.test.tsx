import { describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { render, screen } from "@testing-library/react";

import { ChatMessage } from "@/app/chat/components/chat-message";
import type { ChatMessage as ChatMessageType } from "@/lib/api/ai-chat";

function makeMessage(overrides: Partial<ChatMessageType> = {}): ChatMessageType {
  return {
    id: "550e8400-e29b-41d4-a716-446655440000",
    conversation_id: "550e8400-e29b-41d4-a716-446655440001",
    role: "user",
    content: "Hello",
    model: null,
    prompt_tokens: null,
    completion_tokens: null,
    token_count: null,
    created_at: "2026-07-28T14:00:00Z",
    ...overrides,
  };
}

describe("ChatMessage", () => {
  it("labels a user message", () => {
    render(<ChatMessage message={makeMessage({ role: "user" })} />);
    expect(screen.getByLabelText("user message")).toBeInTheDocument();
    expect(screen.getByText("You")).toBeInTheDocument();
  });

  it("labels an assistant message and shows the model name", () => {
    render(<ChatMessage message={makeMessage({ role: "assistant", model: "qwen3:8b" })} />);
    expect(screen.getByLabelText("assistant message")).toBeInTheDocument();
    expect(screen.getByText("qwen3:8b")).toBeInTheDocument();
  });

  it("renders markdown content as HTML", () => {
    render(<ChatMessage message={makeMessage({ role: "assistant", content: "**bold**" })} />);
    const element = screen.getByText("bold");
    expect(element.tagName).toBe("STRONG");
  });

  it("shows a formatted timestamp", () => {
    render(<ChatMessage message={makeMessage({ created_at: "2026-07-28T14:00:00Z" })} />);
    expect(screen.getByText("2:00 PM")).toBeInTheDocument();
  });

  it("copies the message content to the clipboard", async () => {
    const clipboardSpy = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
    render(<ChatMessage message={makeMessage({ role: "assistant", content: "Copy me" })} />);

    const copyButton = screen.getByRole("button", { name: /Copy message/i });
    await userEvent.click(copyButton);

    expect(clipboardSpy).toHaveBeenCalledWith("Copy me");
    clipboardSpy.mockRestore();
  });

  it("fires the regenerate callback when the regenerate button is clicked", async () => {
    const onRegenerate = vi.fn();
    render(
      <ChatMessage
        message={makeMessage({ role: "assistant", content: "Regenerate me" })}
        onRegenerate={onRegenerate}
        showRegenerate
      />,
    );

    const regenerateButton = screen.getByRole("button", { name: /Regenerate response/i });
    await userEvent.click(regenerateButton);

    expect(onRegenerate).toHaveBeenCalled();
  });

  it("does not show the regenerate action when showRegenerate is false", () => {
    render(
      <ChatMessage
        message={makeMessage({ role: "assistant" })}
        onRegenerate={vi.fn()}
        showRegenerate={false}
      />,
    );

    expect(screen.queryByRole("button", { name: /Regenerate response/i })).not.toBeInTheDocument();
  });
});
