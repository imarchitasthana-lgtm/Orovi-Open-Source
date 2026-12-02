import { describe, expect, it } from "vitest";

import { deriveDataOverview } from "@/lib/trust/derive-data-overview";

import { DATA_CATEGORIES } from "@/lib/trust/types";

import { makeInputs } from "./_factories";

describe("deriveDataOverview", () => {
  it("returns one record per DATA_CATEGORY in stable order", () => {
    const inputs = makeInputs();
    const records = deriveDataOverview(inputs);
    expect(records.length).toBe(DATA_CATEGORIES.length);
    expect(records.map((r) => r.category)).toEqual(DATA_CATEGORIES);
  });

  it("preserves the encryption flag from per-category storage", () => {
    const inputs = makeInputs();
    const records = deriveDataOverview(inputs);
    const interactions = records.find(
      (r) => r.category === "ai_interactions",
    );
    expect(interactions?.encrypted).toBe(false);
    const tasks = records.find((r) => r.category === "tasks");
    expect(tasks?.encrypted).toBe(true);
  });
});
