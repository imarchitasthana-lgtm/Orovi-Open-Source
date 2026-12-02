import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  usePathname: () => "/settings/appearance",
}));

import { SettingsSidebar } from "@/app/(app)/settings/components/settings-sidebar";

describe("SettingsSidebar", () => {
  it("renders category links", () => {
    render(<SettingsSidebar />);

    expect(screen.getByRole("link", { name: "Profile" })).toHaveAttribute("href", "/settings/profile");
    expect(screen.getByRole("link", { name: "Appearance" })).toHaveAttribute("href", "/settings/appearance");
    expect(screen.getByRole("link", { name: "Accessibility" })).toHaveAttribute("href", "/settings/accessibility");
  });

  it("marks the active route", () => {
    render(<SettingsSidebar />);
    const active = screen.getByRole("link", { name: "Appearance" });
    expect(active).toHaveAttribute("aria-current", "page");
  });
});
