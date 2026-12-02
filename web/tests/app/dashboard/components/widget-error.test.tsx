import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { WidgetError } from "@/components/ui/widget-error";

describe("WidgetError", () => {
  it("renders the title and message", () => {
    render(<WidgetError title="Couldn't load tasks" message="Network error" />);
    expect(screen.getByText("Couldn't load tasks")).toBeInTheDocument();
    expect(screen.getByText("Network error")).toBeInTheDocument();
  });

  it("exposes role='alert' for screen readers", () => {
    render(<WidgetError title="Couldn't load tasks" message="Network error" />);
    const alert = screen.getByRole("alert");
    expect(alert).toBeInTheDocument();
    expect(alert).toHaveTextContent("Couldn't load tasks");
  });

  it("calls onRetry when the retry button is clicked", async () => {
    const onRetry = vi.fn();
    render(<WidgetError title="Couldn't load tasks" message="Network error" onRetry={onRetry} />);
    await userEvent.click(screen.getByRole("button", { name: /Retry/i }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("does not render a retry button when onRetry is omitted", () => {
    render(<WidgetError title="Couldn't load tasks" message="Network error" />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
