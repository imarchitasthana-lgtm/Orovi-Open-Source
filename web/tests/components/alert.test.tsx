import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Alert } from "@/components/ui/alert";

describe("Alert", () => {
  it("renders title and children", () => {
    render(<Alert title="Heads up">Details here</Alert>);
    expect(screen.getByRole("alert")).toHaveTextContent("Heads up");
    expect(screen.getByText("Details here")).toBeInTheDocument();
  });

  it("applies semantic variant classes", () => {
    const { rerender } = render(<Alert variant="success">ok</Alert>);
    expect(screen.getByRole("alert")).toHaveClass("text-success");

    rerender(<Alert variant="destructive">bad</Alert>);
    expect(screen.getByRole("alert")).toHaveClass("text-destructive");
  });
});
