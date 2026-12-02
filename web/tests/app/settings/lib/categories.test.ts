import { describe, it, expect } from "vitest";

import {
  SETTINGS_CATEGORIES,
  getSettingsCategory,
  type SettingsCategoryId,
} from "@/app/(app)/settings/lib/categories";

const CLOSED_SET: readonly SettingsCategoryId[] = [
  "personalization",
  "ai",
  "productivity",
  "notifications",
  "privacy_data",
  "security",
  "devices_sync",
  "about_advanced",
];

describe("settings/lib/categories", () => {
  it("exports exactly 8 categories", () => {
    expect(SETTINGS_CATEGORIES).toHaveLength(8);
  });

  it("uses the closed-set of category identifiers", () => {
    const ids = SETTINGS_CATEGORIES.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of CLOSED_SET) {
      expect(ids).toContain(id);
    }
  });

  it("every category has a non-empty itemIds list and an icon name", () => {
    for (const cat of SETTINGS_CATEGORIES) {
      expect(cat.itemIds.length).toBeGreaterThan(0);
      expect(cat.icon.length).toBeGreaterThan(0);
      expect(cat.label.length).toBeGreaterThan(0);
      expect(cat.description.length).toBeGreaterThan(0);
    }
  });

  it("getSettingsCategory returns the matching entry or undefined", () => {
    expect(getSettingsCategory("ai")?.label).toBe("AI");
    expect(getSettingsCategory("__missing__")).toBeUndefined();
  });

  it("label and id follow a deterministic visual order", () => {
    const labelOrder = SETTINGS_CATEGORIES.map((c) => c.label);
    expect(labelOrder[0]).toBe("Personalization");
    expect(labelOrder[labelOrder.length - 1]).toBe("About & Advanced");
  });
});
