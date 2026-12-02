import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { StatCard } from "@/components/ui/stat-card";

describe("StatCard", () => {
  it("renders label and value", () => {
    render(<StatCard label="Tasks" value={42} />);
    expect(screen.getByText("Tasks")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
  });

  it("renders a badge when provided", () => {
    render(<StatCard label="Tasks" value={42} badge="Today" />);
    expect(screen.getByText("Today")).toBeInTheDocument();
  });
});
