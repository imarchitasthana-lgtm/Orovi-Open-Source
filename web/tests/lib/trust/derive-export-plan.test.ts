import { describe, expect, it } from "vitest";

import {
  deriveExportHome,
  deriveExportPlan,
} from "@/lib/trust/derive-export-plan";

import { DATA_CATEGORIES } from "@/lib/trust/types";

import { makeInputs } from "./_factories";

describe("deriveExportPlan", () => {
  it("returns curated by default (6 enabled categories)", () => {
    const inputs = makeInputs();
    const plan = deriveExportPlan(inputs, "curated");
    expect(plan.strategy).toBe("curated");
    expect(plan.total_categories).toBe(6);
    const enabled = plan.choices.filter((c) => c.enabled).map((c) => c.category);
    expect(enabled.length).toBe(6);
    expect(enabled).toContain("tasks");
    expect(enabled).toContain("journal");
    expect(enabled).toContain("knowledge");
    expect(enabled).toContain("memories");
  });

  it("'all' strategy enables every DATA_CATEGORY", () => {
    const inputs = makeInputs();
    const plan = deriveExportPlan(inputs, "all");
    expect(plan.total_categories).toBe(DATA_CATEGORIES.length);
  });

  it("'minimal' strategy enables only memories + AI conversations", () => {
    const inputs = makeInputs();
    const plan = deriveExportPlan(inputs, "minimal");
    expect(plan.total_categories).toBe(2);
    const enabled = plan.choices.filter((c) => c.enabled).map((c) => c.category);
    expect(enabled).toEqual(["memories", "ai_interactions"]);
  });

  it("deriveExportHome returns an ExportConcerns array", () => {
    const inputs = makeInputs();
    const view = deriveExportHome(inputs, "curated");
    expect(view.concerns.length).toBeGreaterThan(0);
  });
});
