import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TrendBadge } from "@/app/(app)/statistics/components/trend-badge";

describe("TrendBadge", () => {
  it("renders an improving trend", () => {
    render(<TrendBadge direction="up" changePercent={12} />);
    expect(screen.getByText(/Improving/i)).toBeInTheDocument();
    expect(screen.getByText(/\+12%/i)).toBeInTheDocument();
  });

  it("renders a declining trend", () => {
    render(<TrendBadge direction="down" changePercent={-5} />);
    expect(screen.getByText(/Declining/i)).toBeInTheDocument();
    expect(screen.getByText(/-5%/i)).toBeInTheDocument();
  });

  it("renders a stable trend", () => {
    render(<TrendBadge direction="neutral" changePercent={0} />);
    expect(screen.getByText(/Stable/i)).toBeInTheDocument();
  });

  it("uses a custom label when provided", () => {
    render(<TrendBadge direction="up" changePercent={8} label="+8% vs last week" />);
    expect(screen.getByText(/\+8% vs last week/i)).toBeInTheDocument();
  });
});
