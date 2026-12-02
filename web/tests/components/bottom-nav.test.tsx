import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { BottomNav, PRIMARY_DESTINATIONS, __testables } from "@/components/layout/bottom-nav";
import { isPathActive, isNavigationItemActive } from "@/config/navigation";

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
}));

describe("BottomNav", () => {
  it("exposes five growth destinations with AI last", () => {
    expect(PRIMARY_DESTINATIONS).toHaveLength(5);
    expect(__testables.AI_INDEX).toBe(4);
    expect(PRIMARY_DESTINATIONS[__testables.AI_INDEX]?.label).toBe("Orovi AI");
    expect(PRIMARY_DESTINATIONS[__testables.AI_INDEX]?.href).toBe("/ai");
  });

  it("isPathActive detects exact matches and nested paths", () => {
    expect(isPathActive("/dashboard", "/dashboard")).toBe(true);
    expect(isPathActive("/dashboard/today", "/dashboard")).toBe(true);
    expect(isPathActive("/journal/composer", "/journal")).toBe(true);
    expect(isPathActive("/ai", "/dashboard")).toBe(false);
    expect(isPathActive("/tasks", "/dashboard-area")).toBe(false);
    expect(isPathActive(null, "/dashboard")).toBe(false);
  });

  it("isPathActive is empty-href safe", () => {
    // The empty-href guard is what stops every tile from lighting up
    // as active when a malformed item slips into mobilePrimary.
    expect(isPathActive("/dashboard", "")).toBe(false);
    expect(isPathActive("/anything", "")).toBe(false);
    expect(isPathActive(null, "")).toBe(false);
  });

  it("isNavigationItemActive inherits empty-href safety via delegation", () => {
    // Pin the TRANSITIVE behavior so a future refactor of the canonical
    // helper can't silently drop the empty-href guard it gets from
    // delegating to isPathActive.
    expect(isNavigationItemActive({ label: "", href: "", items: undefined }, "/dashboard")).toBe(
      false,
    );
    expect(
      isNavigationItemActive({ label: "Today", href: "", items: undefined }, "/anything", true),
    ).toBe(false);
  });

  it("renders all five destinations with accessible names", () => {
    render(<BottomNav />);
    const nav = screen.getByLabelText("Primary");
    expect(nav.tagName.toLowerCase()).toBe("nav");
    for (const d of PRIMARY_DESTINATIONS) {
      expect(within(nav).getByText(d.label)).toBeInTheDocument();
      expect(within(nav).getByLabelText(d.ariaLabel)).toBeInTheDocument();
    }
  });

  it("marks the active destination with aria-current page", () => {
    render(<BottomNav />);
    const today = screen.getByLabelText("Today's dashboard");
    expect(today).toHaveAttribute("aria-current", "page");
    // Other destinations should NOT be marked current. We assert
    // against one item that is definitely not in the active set
    // (Goals in this fixture).
    expect(screen.getByLabelText("Growth Graph")).not.toHaveAttribute("aria-current", "page");
  });

  it("hides itself on tablet landscape and up via Tailwind md:hidden", () => {
    render(<BottomNav />);
    const nav = screen.getByLabelText("Primary");
    expect(nav.className).toContain("md:hidden");
    // The raised orb indicator is rendered for the centered slot only.
    const centerLink = screen.getByLabelText("Orovi AI Home");
    expect(centerLink.className).toContain("relative");
    // Active non-center destinations render an active dot indicator.
    const todayLink = screen.getByLabelText("Today's dashboard");
    expect(todayLink.className).toContain("text-primary");
  });
});
