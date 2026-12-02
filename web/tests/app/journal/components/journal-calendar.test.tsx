import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";

import { JournalCalendar } from "@/app/(app)/journal/components/journal-calendar";
import { queryKeys } from "@/lib/api/query-keys";
import { QueryClientProvider } from "@tanstack/react-query";

function createCalendarQueryClient() {
  const now = new Date();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const dateString = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-15`;
  client.setQueryData(queryKeys.journal.calendar(now.getFullYear(), now.getMonth() + 1), {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    days: [
      {
        date: dateString,
        entry_id: "550e8400-e29b-41d4-a716-446655440002",
      },
    ],
  });
  return client;
}

describe("JournalCalendar", () => {
  it("renders the current month header", () => {
    render(
      <QueryClientProvider client={createCalendarQueryClient()}>
        <JournalCalendar />
      </QueryClientProvider>,
    );

    expect(screen.getByText("Calendar")).toBeInTheDocument();
  });

  it("links to an entry on a day with a journal entry", () => {
    render(
      <QueryClientProvider client={createCalendarQueryClient()}>
        <JournalCalendar activeEntryId="550e8400-e29b-41d4-a716-446655440002" />
      </QueryClientProvider>,
    );

    const link = screen.getByRole("link", { name: /15/i });
    expect(link).toHaveAttribute("href", "/journal/550e8400-e29b-41d4-a716-446655440002");
    expect(link).toHaveAttribute("aria-current", "page");
  });

  it("matches backend date strings without timezone shifting", () => {
    // Seed a day near the end of the month so an UTC offset could shift it
    // into the next month. The calendar should still render the link.
    const now = new Date();
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(queryKeys.journal.calendar(now.getFullYear(), now.getMonth() + 1), {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      days: [
        {
          date: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-28`,
          entry_id: "550e8400-e29b-41d4-a716-446655440005",
        },
      ],
    });

    render(
      <QueryClientProvider client={client}>
        <JournalCalendar />
      </QueryClientProvider>,
    );

    expect(screen.getByRole("link", { name: /28/i })).toHaveAttribute(
      "href",
      "/journal/550e8400-e29b-41d4-a716-446655440005",
    );
  });
});
