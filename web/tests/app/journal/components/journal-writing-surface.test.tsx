import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { JournalWritingSurface } from "@/app/(app)/journal/components/journal-writing-surface";
import { Wrapper } from "@/tests/wrapper";
import type { JournalEntry } from "@/lib/api/journal";

const mockEntry: JournalEntry = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  profile_id: "550e8400-e29b-41d4-a716-446655440001",
  entry_date: "2026-07-28",
  content: "Started running again this morning.",
  content_format: "markdown",
  revision_id: 3,
  tags: ["habit"],
  entry_metadata: { mood: "ok" },
  extraction_status: "pending",
  extraction_run_at: null,
  created_at: "2026-07-28T10:00:00Z",
  updated_at: "2026-07-28T10:00:00Z",
};

describe("JournalWritingSurface", () => {
  it("renders the entry date, word count, and reading time", () => {
    render(
      <Wrapper>
        <JournalWritingSurface entry={mockEntry} />
      </Wrapper>,
    );

    expect(screen.getByText("2026-07-28")).toBeInTheDocument();
    expect(screen.getByText(/5 words/)).toBeInTheDocument();
    expect(screen.getByText(/~1 min read/)).toBeInTheDocument();
  });

  it("renders the formatting toolbar", () => {
    render(
      <Wrapper>
        <JournalWritingSurface entry={mockEntry} />
      </Wrapper>,
    );

    expect(screen.getByLabelText(/Bold/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Italic/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Show preview/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Enter focus mode/i })).toBeInTheDocument();
  });

  it("toggles preview mode", async () => {
    render(
      <Wrapper>
        <JournalWritingSurface entry={mockEntry} />
      </Wrapper>,
    );

    const previewButton = screen.getByRole("button", { name: /Show preview/i });
    await userEvent.click(previewButton);

    expect(screen.getByText("Started running again this morning.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Hide preview/i })).toBeInTheDocument();
  });

  it("enters and exits focus mode", async () => {
    render(
      <Wrapper>
        <JournalWritingSurface entry={mockEntry} />
      </Wrapper>,
    );

    const focusButton = screen.getByRole("button", { name: /Focus/i });
    await userEvent.click(focusButton);

    expect(screen.getByRole("dialog", { name: /Focus mode/i })).toBeInTheDocument();

    const exitButton = screen.getByRole("button", { name: /Exit focus mode/i });
    await userEvent.click(exitButton);

    expect(screen.queryByRole("dialog", { name: /Focus mode/i })).not.toBeInTheDocument();
  });
});
