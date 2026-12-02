import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { NavLink } from "@/components/layout/nav-link";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

describe("NavLink", () => {
  it("renders children as a node", () => {
    render(<NavLink href="/dashboard">Dashboard</NavLink>);
    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute("href", "/dashboard");
  });

  it("calls children as a function with isActive", () => {
    render(
      <NavLink href="/dashboard">
        {({ isActive }) => (isActive ? "Active" : "Inactive")}
      </NavLink>,
    );
    expect(screen.getByRole("link", { name: "Inactive" })).toBeInTheDocument();
  });
});
