import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { ChatSidebar } from "@/app/chat/components/chat-sidebar";
import { queryKeys } from "@/lib/api/query-keys";
import type { Conversation } from "@/lib/api/ai-chat";

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>;
}

const mockConversations: Conversation[] = [
  {
    id: "550e8400-e29b-41d4-a716-446655440001",
    profile_id: "550e8400-e29b-41d4-a716-446655440000",
    title: "Weekly planning",
    created_at: "2026-07-28T10:00:00Z",
    updated_at: "2026-07-28T10:00:00Z",
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440002",
    profile_id: "550e8400-e29b-41d4-a716-446655440000",
    title: "Running habits",
    created_at: "2026-07-27T10:00:00Z",
    updated_at: "2026-07-27T10:00:00Z",
  },
];

vi.mock("next/navigation", () => ({
  usePathname: () => "/chat/550e8400-e29b-41d4-a716-446655440001",
  useRouter: () => ({ push: vi.fn() }),
}));

describe("ChatSidebar", () => {
  it("renders the new chat button", () => {
    render(<ChatSidebar />, { wrapper });

    expect(screen.getByRole("link", { name: /New chat/i })).toHaveAttribute("href", "/chat");
  });

  it("renders conversations and highlights the active one", () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(queryKeys.ai.conversations(), mockConversations);

    render(<ChatSidebar />, {
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    });

    const activeLink = screen.getByRole("link", { name: /Weekly planning/i });
    expect(activeLink).toHaveAttribute("aria-current", "page");
    expect(screen.getByText("Running habits")).toBeInTheDocument();
  });

  it("filters conversations by search query", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(queryKeys.ai.conversations(), mockConversations);

    render(<ChatSidebar />, {
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    });

    const searchInput = screen.getByRole("searchbox", { name: /Search recent conversations/i });
    await userEvent.type(searchInput, "running");

    await waitFor(() => {
      expect(screen.queryByText("Weekly planning")).not.toBeInTheDocument();
      expect(screen.getByText("Running habits")).toBeInTheDocument();
    });
  });

  it("shows a message when no conversations match the search", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(queryKeys.ai.conversations(), mockConversations);

    render(<ChatSidebar />, {
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    });

    const searchInput = screen.getByRole("searchbox", { name: /Search recent conversations/i });
    await userEvent.type(searchInput, "nonexistent");

    await waitFor(() => {
      expect(screen.getByText(/No chats match your search/i)).toBeInTheDocument();
    });
  });
});
