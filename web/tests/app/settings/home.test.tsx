import { describe, it, expect, vi } from "vitest";
import React from "react";
import { render, screen } from "@testing-library/react";

// ForwardRef-compatible mock for next/link so React's link rendering
// doesn't trip on a missing ref-aware component when
// SettingsHomeClient (and the children it mounts) calls Link.
vi.mock("next/link", () => ({
  default: React.forwardRef(function MockLink(
    { children, href, ...rest }: { children: React.ReactNode; href: string },
    ref: React.Ref<HTMLAnchorElement>,
  ) {
    return (
      <a ref={ref} href={href} {...rest}>
        {children}
      </a>
    );
  }),
}));

// SettingsSearchBar (mounted via SettingsHomeClient) reads useRouter()
// from next/navigation. The test runner has no router context, so
// we stub push / replace / refresh so the hook returns a callable
// proxy without crashing.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

import { SettingsHomeClient } from "@/app/(app)/settings/home/settings-home-client";
import { SETTINGS_CATEGORIES } from "@/app/(app)/settings/lib/categories";

describe("SettingsHomeClient", () => {
  it("renders the page heading and copy", () => {
    render(<SettingsHomeClient />);
    expect(
      screen.getByRole("heading", { level: 1, name: /Make Orovi yours/i }),
    ).toBeInTheDocument();
  });

  it("renders search and everyday categories without exposing developer controls", () => {
    render(<SettingsHomeClient />);
    expect(screen.getByRole("search", { name: /Find settings/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: /Everyday settings/i })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Advanced settings/i })).not.toBeInTheDocument();
    expect(screen.queryByText("AI core")).not.toBeInTheDocument();
  });

  it("renders common category cards without the advanced category", () => {
    render(<SettingsHomeClient />);
    for (const cat of SETTINGS_CATEGORIES.filter((category) => category.id !== "about_advanced")) {
      expect(
        screen.getByRole("region", { name: `${cat.label} settings` }),
      ).toBeInTheDocument();
    }
    expect(screen.queryByRole("region", { name: /About & Advanced settings/i })).not.toBeInTheDocument();
  });
});
