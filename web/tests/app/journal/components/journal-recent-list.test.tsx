import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { JournalRecentList } from "@/app/(app)/journal/components/journal-recent-list";
import { queryKeys } from "@/lib/api/query-keys";
import type { JournalEntry } from "@/lib/api/journal";

const mockEntry: JournalEntry = {
  id: "550e8400-e29b-41d4-a716-446655440003",
  profile_id: "550e8400-e29b-41d4-a716-446655440001",
  entry_date: "2026-07-27",
  content: "Reflected on the week.\nLooking forward to the weekend.",
  content_format: "markdown",
  revision_id: 2,
  tags: null,
  entry_metadata: null,
  extraction_status: "completed",
  extraction_run_at: null,
  created_at: "2026-07-27T10:00:00Z",
  updated_at: "2026-07-27T10:00:00Z",
};

function createRecentQueryClient() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(queryKeys.journal.recent(7), [mockEntry]);
  return client;
}

describe("JournalRecentList", () => {
  it("renders a recent entry's date and word count", () => {
    render(
      <QueryClientProvider client={createRecentQueryClient()}>
        <JournalRecentList activeEntryId={mockEntry.id} />
      </QueryClientProvider>,
    );

    expect(screen.getByText("Jul 27, 2026")).toBeInTheDocument();
    expect(screen.getByText("9 words")).toBeInTheDocument();
  });

  it("marks the active entry with aria-current", () => {
    render(
      <QueryClientProvider client={createRecentQueryClient()}>
        <JournalRecentList activeEntryId={mockEntry.id} />
      </QueryClientProvider>,
    );

    const link = screen.getByRole("link", { name: /Jul 27, 2026/i });
    expect(link).toHaveAttribute("aria-current", "page");
  });
});
