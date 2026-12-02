import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import { OroviOrb } from "@/components/ui/orovi-orb";

describe("<OroviOrb>", () => {
  it("renders dormant by default with the Orovi label", () => {
    render(<OroviOrb />);
    expect(screen.getByRole("img", { name: "Orovi" })).toBeInTheDocument();
  });

  it("switches the label to 'Listening' in the listening state", () => {
    render(<OroviOrb state="listening" />);
    expect(screen.getByRole("img", { name: "Listening" })).toBeInTheDocument();
  });

  it("switches the label to 'Thinking' in the thinking state", () => {
    render(<OroviOrb state="thinking" />);
    expect(screen.getByRole("img", { name: "Thinking" })).toBeInTheDocument();
  });

  it("renders the SVG with the right viewBox", () => {
    const { container } = render(<OroviOrb state="dormant" />);
    const svg = container.querySelector("svg[viewBox='0 0 64 64']");
    expect(svg).toBeInTheDocument();
  });

  it("renders an explicit label override when provided", () => {
    render(<OroviOrb state="thinking" label="Orovius" />);
    expect(screen.getByRole("img", { name: "Orovius" })).toBeInTheDocument();
  });
});
