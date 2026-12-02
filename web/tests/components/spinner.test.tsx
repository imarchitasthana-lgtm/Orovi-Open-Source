import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Spinner } from "@/components/ui/spinner";

describe("Spinner", () => {
  it("renders a status indicator", () => {
    render(<Spinner />);
    expect(screen.getByLabelText("Loading")).toBeInTheDocument();
  });

  it("uses the provided label", () => {
    render(<Spinner label="Saving" />);
    expect(screen.getByLabelText("Saving")).toBeInTheDocument();
  });
});
