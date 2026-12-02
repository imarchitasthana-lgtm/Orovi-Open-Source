import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { InsightCard } from "@/app/(app)/statistics/components/insight-card";
import type { Insight } from "@/lib/api/statistics";

describe("InsightCard", () => {
  it("renders the insight message and domain", () => {
    const insight: Insight = {
      id: "test-1",
      domain: "tasks",
      type: "warning",
      message: "3 overdue tasks need attention.",
      priority: "high",
    };

    render(<InsightCard insight={insight} />);

    expect(screen.getByText("3 overdue tasks need attention.")).toBeInTheDocument();
    expect(screen.getByText(/tasks · warning/i)).toBeInTheDocument();
  });

  it("renders milestone insights", () => {
    const insight: Insight = {
      id: "test-2",
      domain: "journal",
      type: "milestone",
      message: "10-day streak!",
      priority: "medium",
    };

    render(<InsightCard insight={insight} />);

    expect(screen.getByText("10-day streak!")).toBeInTheDocument();
  });
});
