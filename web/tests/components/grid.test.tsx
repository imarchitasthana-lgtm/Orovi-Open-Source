import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Grid } from "@/components/layout/grid";

describe("Grid", () => {
  it("renders with a static column class", () => {
    render(<Grid cols={[1, 2, 3]}>content</Grid>);
    const grid = screen.getByText("content");
    expect(grid).toHaveClass("grid-cols-1");
    expect(grid).toHaveClass("md:grid-cols-2");
    expect(grid).toHaveClass("lg:grid-cols-3");
  });

  it("falls back to one column for invalid counts", () => {
    render(<Grid cols={[20, 20, 20]}>content</Grid>);
    expect(screen.getByText("content")).toHaveClass("grid-cols-1");
  });
});
