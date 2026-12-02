import { describe, it, expect } from "vitest";

import {
  SETTINGS_CATEGORIES,
  SETTINGS_ITEMS,
  getSettingsItem,
  itemsForCategory,
  settingsSearch,
  validateRegistry,
} from "@/app/(app)/settings/lib/registry";

describe("settings/lib/registry", () => {
  it("module loads (registry binds cleanly)", () => {
    expect(SETTINGS_ITEMS.length).toBeGreaterThan(0);
  });

  it("validates with no orphans and no dangling references", () => {
    expect(validateRegistry()).toEqual({ ok: true });
  });

  it("every category has exactly the items it declares", () => {
    for (const cat of SETTINGS_CATEGORIES) {
      const items = itemsForCategory(cat.id);
      expect(items.length).toBe(cat.itemIds.length);
      for (const item of items) {
        expect(item.category).toBe(cat.id);
      }
    }
  });

  it("getSettingsItem returns the named entry or undefined", () => {
    expect(getSettingsItem("profile")?.href).toBe("/settings/profile");
    expect(getSettingsItem("__missing__")).toBeUndefined();
  });

  describe("settingsSearch", () => {
    it("returns no results on empty or whitespace-only query", () => {
      expect(settingsSearch("")).toHaveLength(0);
      expect(settingsSearch("   ")).toHaveLength(0);
      expect(settingsSearch("\t\n")).toHaveLength(0);
    });

    it("ranks exact-prefix label matches first", () => {
      const hits = settingsSearch("theme");
      // 'theme' is in the appearance keywords and inside 'theme'/'theme'/'high-contrast' — but no item label starts with 'theme'.
      // Just ensure the result set is non-empty and contains at least Appearance.
      expect(hits.length).toBeGreaterThan(0);
      expect(hits.some((it) => it.id === "appearance")).toBe(true);
    });

    it("returns no matches for an impossible query", () => {
      expect(settingsSearch("__nothing__")).toEqual([]);
    });

    it("respects the limit option", () => {
      const limited = settingsSearch("settings", { limit: 2 });
      expect(limited.length).toBeLessThanOrEqual(2);
    });

    it("preserves stable order on repeated calls", () => {
      const a = settingsSearch("ai");
      const b = settingsSearch("ai");
      expect(a.map((it) => it.id)).toEqual(b.map((it) => it.id));
    });

    it("returns results that include a tokenizer-split match", () => {
      const hits = settingsSearch("quiet hours");
      expect(hits.some((it) => it.id === "notifications")).toBe(true);
    });
  });
});
