import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

// SettingsSearchBar uses `useRouter()` for client-side navigation
// on Enter. The test runner has no router context, so we stub
// push / replace / refresh to keep the hook callable.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

import { SettingsSearchBar } from "@/app/(app)/settings/components/settings-search-bar";

describe("SettingsSearchBar", () => {
  it("renders the search input with a placeholder and a sr-only label", () => {
    render(<SettingsSearchBar />);
    expect(screen.getByRole("search", { name: /Find settings/ })).toBeInTheDocument();
    const input = screen.getByRole("searchbox", { name: /Find a setting/ });
    expect(input).toBeInTheDocument();
  });

  it("shows the empty-state message when query has no matches", () => {
    render(<SettingsSearchBar />);
    const input = screen.getByRole("searchbox", { name: /Find a setting/ });
    fireEvent.change(input, { target: { value: "__nothing__" } });
    expect(
      screen.getByText(/No settings match/),
    ).toBeInTheDocument();
  });

  it("renders a result list when at least one match is found", () => {
    render(<SettingsSearchBar />);
    const input = screen.getByRole("searchbox", { name: /Find a setting/ });
    fireEvent.change(input, { target: { value: "dark mode" } });
    // 'Appearance' includes 'dark' as a keyword → should appear.
    expect(screen.getAllByRole("link").length).toBeGreaterThan(0);
  });

  it("does not show results when the query is empty", () => {
    render(<SettingsSearchBar />);
    expect(screen.queryByText(/No settings match/)).toBeNull();
  });
});
