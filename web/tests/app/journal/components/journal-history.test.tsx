import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { JournalHistory } from "@/app/(app)/journal/components/journal-history";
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

describe("JournalHistory", () => {
  it("renders the history trigger", () => {
    render(
      <Wrapper>
        <JournalHistory entry={mockEntry} />
      </Wrapper>,
    );

    expect(screen.getByRole("button", { name: /History/i })).toBeInTheDocument();
  });

  it("opens the revision history sheet", async () => {
    render(
      <Wrapper>
        <JournalHistory entry={mockEntry} />
      </Wrapper>,
    );

    const trigger = screen.getByRole("button", { name: /History/i });
    await userEvent.click(trigger);

    expect(screen.getByText("Revision history")).toBeInTheDocument();
    expect(screen.getByText("Limited history available")).toBeInTheDocument();
    expect(screen.getByText("Revision 3")).toBeInTheDocument();
  });
});
