import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Hide, Show } from "@/components/layout/responsive";

describe("Responsive", () => {
  it("Show renders children with hidden by default", () => {
    render(<Show above="md">Visible on md+</Show>);
    expect(screen.getByText("Visible on md+")).toHaveClass("hidden");
  });

  it("Hide renders children with flex by default", () => {
    render(<Hide above="md">Hidden on md+</Hide>);
    expect(screen.getByText("Hidden on md+")).toHaveClass("flex");
  });
});
