import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import { ChatConversationView } from "@/app/chat/components/chat-conversation-view";
import { Wrapper } from "@/tests/wrapper";

const mockUseConversation = vi.fn();
const mockUseChatStream = vi.fn();
const mockUseDeleteConversation = vi.fn();

vi.mock("@/hooks/use-ai-chat", () => ({
  useConversation: (id: string) => mockUseConversation(id),
  useChatStream: () => mockUseChatStream(),
  useDeleteConversation: () => mockUseDeleteConversation(),
}));

describe("ChatConversationView", () => {
  it("renders a loading state while the conversation is loading", () => {
    mockUseConversation.mockReturnValue({
      data: null,
      isLoading: true,
      error: null,
      refetch: vi.fn(),
    });
    mockUseChatStream.mockReturnValue({
      send: vi.fn(),
      cancel: vi.fn(),
      isStreaming: false,
      isCancelled: false,
      streamedText: "",
      error: null,
      reset: vi.fn(),
    });
    mockUseDeleteConversation.mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    });

    render(
      <Wrapper>
        <ChatConversationView conversationId="550e8400-e29b-41d4-a716-446655440001" />
      </Wrapper>,
    );

    expect(screen.getByText("Loading conversation…")).toBeInTheDocument();
  });

  it("renders an empty prompt when there are no messages", () => {
    mockUseConversation.mockReturnValue({
      data: { conversation: { id: "550e8400-e29b-41d4-a716-446655440001" }, messages: [] },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });
    mockUseChatStream.mockReturnValue({
      send: vi.fn(),
      cancel: vi.fn(),
      isStreaming: false,
      isCancelled: false,
      streamedText: "",
      error: null,
      reset: vi.fn(),
    });
    mockUseDeleteConversation.mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    });

    render(
      <Wrapper>
        <ChatConversationView conversationId="550e8400-e29b-41d4-a716-446655440001" />
      </Wrapper>,
    );

    expect(screen.getByRole("heading", { name: "Ask Orovi anything" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Summarize my week" })).toBeInTheDocument();
  });
});
