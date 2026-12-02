import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

// `vi.mock` is hoisted above this file's top-level statements, so any
// reference inside the factory must itself be hoisted by vitest.
// `vi.hoisted` exposes a closure that runs at hoist time so we can
// define `vi.fn()` once and reuse it both inside the mock and the test.
const { useJournalRecent } = vi.hoisted(() => ({
  useJournalRecent: vi.fn(),
}));

vi.mock("@/hooks/use-journal", () => ({
  useJournalRecent: (limit: number) => useJournalRecent(limit),
}));

import JournalHomePage from "@/app/(app)/journal/page";

describe("JournalIndexPage", () => {
  it("renders the journal dashboard heading", () => {
    useJournalRecent.mockReturnValue({
      data: [],
      isLoading: false,
      error: null,
    });

    render(<JournalHomePage />);
    expect(screen.getAllByText(/Journal/i).length).toBeGreaterThan(0);
  });
});
