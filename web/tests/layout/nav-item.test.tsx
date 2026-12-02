import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import { NavItem } from "@/components/layout/nav-item";

vi.mock("next/navigation", () => ({
  usePathname: () => "/tasks",
}));

describe("NavItem", () => {
  it("renders a link with the provided label", () => {
    render(<NavItem href="/tasks">Tasks</NavItem>);
    expect(screen.getByRole("link", { name: /Tasks/ })).toBeInTheDocument();
  });

  it("renders an icon when provided", () => {
    render(
      <NavItem href="/tasks" icon={<span data-testid="icon" />}>
        Tasks
      </NavItem>,
    );
    expect(screen.getByTestId("icon")).toBeInTheDocument();
  });
});
