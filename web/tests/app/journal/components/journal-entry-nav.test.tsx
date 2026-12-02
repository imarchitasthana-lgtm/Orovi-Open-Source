import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";

import { JournalEntryNav } from "@/app/(app)/journal/components/journal-entry-nav";
import { Wrapper } from "@/tests/wrapper";
import { queryKeys } from "@/lib/api/query-keys";
import type { JournalEntry } from "@/lib/api/journal";

const entries: JournalEntry[] = [
  {
    id: "550e8400-e29b-41d4-a716-446655440000",
    profile_id: "550e8400-e29b-41d4-a716-446655440001",
    entry_date: "2026-07-26",
    content: "Older entry.",
    content_format: "markdown",
    revision_id: 1,
    tags: null,
    entry_metadata: null,
    extraction_status: "pending",
    extraction_run_at: null,
    created_at: "2026-07-26T10:00:00Z",
    updated_at: "2026-07-26T10:00:00Z",
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440002",
    profile_id: "550e8400-e29b-41d4-a716-446655440001",
    entry_date: "2026-07-27",
    content: "Middle entry.",
    content_format: "markdown",
    revision_id: 2,
    tags: null,
    entry_metadata: null,
    extraction_status: "pending",
    extraction_run_at: null,
    created_at: "2026-07-27T10:00:00Z",
    updated_at: "2026-07-27T10:00:00Z",
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440003",
    profile_id: "550e8400-e29b-41d4-a716-446655440001",
    entry_date: "2026-07-28",
    content: "Newest entry.",
    content_format: "markdown",
    revision_id: 3,
    tags: null,
    entry_metadata: null,
    extraction_status: "pending",
    extraction_run_at: null,
    created_at: "2026-07-28T10:00:00Z",
    updated_at: "2026-07-28T10:00:00Z",
  },
];

function renderWithRecent(entry: JournalEntry) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(queryKeys.journal.recent(200), entries);
  return render(
    <Wrapper client={client}>
      <JournalEntryNav entry={entry} />
    </Wrapper>,
  );
}

describe("JournalEntryNav", () => {
  it("links to the previous and next entries", () => {
    renderWithRecent(entries[1]!);

    const previous = screen.getByRole("link", { name: /Previous/i });
    const next = screen.getByRole("link", { name: /Next/i });

    expect(previous).toHaveAttribute("href", `/journal/${entries[0]!.id}`);
    expect(next).toHaveAttribute("href", `/journal/${entries[2]!.id}`);
  });

  it("disables the previous button on the oldest entry", () => {
    renderWithRecent(entries[0]!);

    expect(screen.getByRole("button", { name: /Previous/i })).toBeDisabled();
    expect(screen.getByRole("link", { name: /Next/i })).toHaveAttribute(
      "href",
      `/journal/${entries[1]!.id}`,
    );
  });
});
