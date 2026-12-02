import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ChartCard } from "@/app/(app)/statistics/components/chart-card";

describe("ChartCard", () => {
  it("renders the title and children", () => {
    render(
      <ChartCard title="Task Status">
        <div data-testid="chart">Chart content</div>
      </ChartCard>,
    );

    expect(screen.getByText("Task Status")).toBeInTheDocument();
    expect(screen.getByTestId("chart")).toBeInTheDocument();
  });

  it("shows a loading state when isLoading is true", () => {
    render(<ChartCard title="Trends" isLoading loadingLabel="Loading trends…" />);

    expect(screen.getByText("Loading trends…")).toBeInTheDocument();
  });

  it("does not force a fixed height for list-based content", () => {
    const { container } = render(
      <ChartCard title="Insights" autoHeight>
        <div data-testid="list">List content</div>
      </ChartCard>,
    );

    expect(screen.getByTestId("list")).toBeInTheDocument();
    expect(container.querySelector(".h-64")).not.toBeInTheDocument();
  });
});
