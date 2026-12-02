import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { SettingsCategoryCard } from "@/app/(app)/settings/components/settings-category-card";
import {
  SETTINGS_CATEGORIES,
  getSettingsCategory,
  type SettingsCategoryId,
} from "@/app/(app)/settings/lib/categories";
import { validateRegistry } from "@/app/(app)/settings/lib/registry";

describe("SettingsCategoryCard", () => {
  it("validateRegistry yields ok:true — guarantees every category references a real item", () => {
    expect(validateRegistry()).toEqual({ ok: true });
  });

  it("renders one card for every category without throwing", () => {
    for (const cat of SETTINGS_CATEGORIES) {
      const { unmount } = render(<SettingsCategoryCard category={cat} />);
      unmount();
    }
  });

  it("renders the category card with a primary CTA to the first item", () => {
    const cat = getSettingsCategory("personalization" as SettingsCategoryId)!;
    render(<SettingsCategoryCard category={cat} />);
    // Profile is the first declared item in Personalization.
    const cta = screen.getByRole("link", { name: /Open Profile/ });
    expect(cta).toHaveAttribute("href", "/settings/profile");
  });

  it("is labelled with the category name + 'settings' suffix", () => {
    const cat = getSettingsCategory("ai" as SettingsCategoryId)!;
    render(<SettingsCategoryCard category={cat} />);
    expect(
      screen.getByRole("region", { name: /AI settings/ }),
    ).toBeInTheDocument();
  });
});
