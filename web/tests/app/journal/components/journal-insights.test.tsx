import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { JournalInsights } from "@/app/(app)/journal/components/journal-insights";
import { Wrapper } from "@/tests/wrapper";
import type { JournalEntry } from "@/lib/api/journal";

const mockEntry: JournalEntry = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  profile_id: "550e8400-e29b-41d4-a716-446655440001",
  entry_date: "2026-07-28",
  content: "Test entry.",
  content_format: "markdown",
  revision_id: 3,
  tags: null,
  entry_metadata: null,
  extraction_status: "pending",
  extraction_run_at: null,
  created_at: "2026-07-28T10:00:00Z",
  updated_at: "2026-07-28T10:00:00Z",
};

describe("JournalInsights", () => {
  it("renders the insights trigger", () => {
    render(
      <Wrapper>
        <JournalInsights entry={mockEntry} />
      </Wrapper>,
    );

    expect(screen.getByRole("button", { name: /Insights/i })).toBeInTheDocument();
  });

  it("opens the insights sheet with placeholder sections", async () => {
    render(
      <Wrapper>
        <JournalInsights entry={mockEntry} />
      </Wrapper>,
    );

    const trigger = screen.getByRole("button", { name: /Insights/i });
    await userEvent.click(trigger);

    expect(screen.getByText("AI Summary")).toBeInTheDocument();
    expect(screen.getByText("Related Entries")).toBeInTheDocument();
    expect(screen.getByText("Backlinks")).toBeInTheDocument();
    expect(screen.getByText("Extracted Memories")).toBeInTheDocument();
  });
});
