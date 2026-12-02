import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MetricCard } from "@/components/ui/metric-card";

describe("MetricCard", () => {
  it("renders label, value, and delta", () => {
    render(<MetricCard label="Focus hours" value={5.5} delta={12} trend="up" />);
    expect(screen.getByText("Focus hours")).toBeInTheDocument();
    expect(screen.getByText("5.5")).toBeInTheDocument();
    expect(screen.getByText("+12%")).toBeInTheDocument();
  });
});
