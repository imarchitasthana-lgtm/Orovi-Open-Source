import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SectionHeader } from "@/components/ui/section-header";

describe("SectionHeader", () => {
  it("renders title and description", () => {
    render(<SectionHeader title="Tasks" description="Manage your work" />);
    expect(screen.getByRole("heading", { name: "Tasks" })).toBeInTheDocument();
    expect(screen.getByText("Manage your work")).toBeInTheDocument();
  });

  it("renders an action slot", () => {
    render(<SectionHeader title="Tasks" action={<button type="button">Add</button>} />);
    expect(screen.getByRole("button", { name: "Add" })).toBeInTheDocument();
  });
});
