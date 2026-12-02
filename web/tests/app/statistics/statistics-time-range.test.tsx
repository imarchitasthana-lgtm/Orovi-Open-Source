import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { StatisticsTimeRange } from "@/app/(app)/statistics/components/statistics-time-range";

describe("StatisticsTimeRange", () => {
  it("renders all time range options", () => {
    render(<StatisticsTimeRange value="month" onChange={() => {}} />);

    expect(screen.getByRole("button", { name: /Today/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /This Week/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /This Month/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /This Year/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /All Time/i })).toBeInTheDocument();
  });

  it("marks the active range with aria-pressed", () => {
    render(<StatisticsTimeRange value="month" onChange={() => {}} />);

    expect(screen.getByRole("button", { name: /This Month/i })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: /Today/i })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("calls onChange when a different range is selected", async () => {
    const onChange = vi.fn();
    render(<StatisticsTimeRange value="month" onChange={onChange} />);

    await userEvent.click(screen.getByRole("button", { name: /This Week/i }));
    expect(onChange).toHaveBeenCalledWith("week");
  });
});
