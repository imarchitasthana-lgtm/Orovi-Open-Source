import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PageHeader } from "@/components/ui/page-header";

describe("PageHeader", () => {
  it("renders title and description", () => {
    render(<PageHeader title="Dashboard" description="Your mission control" />);
    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
    expect(screen.getByText("Your mission control")).toBeInTheDocument();
  });

  it("renders a back link when provided", () => {
    render(<PageHeader title="Detail" back={{ href: "/" }} />);
    expect(screen.getByRole("link", { name: /Back/i })).toHaveAttribute("href", "/");
  });
});
