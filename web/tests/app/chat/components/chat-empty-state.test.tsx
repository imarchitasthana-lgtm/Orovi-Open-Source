import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ChatEmptyState } from "@/app/chat/components/chat-empty-state";

describe("ChatEmptyState", () => {
  it("renders a minimal heading", () => {
    render(<ChatEmptyState />);

    expect(screen.getByRole("heading", { name: "Ask Orovi anything" })).toBeInTheDocument();
  });

  it("fires the suggestion callback when a suggestion is clicked", async () => {
    const onSuggestion = vi.fn();
    render(<ChatEmptyState onSuggestion={onSuggestion} />);

    const suggestion = screen.getByRole("button", { name: /Summarize my week/i });
    await userEvent.click(suggestion);

    expect(onSuggestion).toHaveBeenCalledWith("Summarize my week.");
  });
});
