import { describe, expect, it } from "vitest";

import { deriveStorageTransparency } from "@/lib/trust/derive-storage-transparency";

import { DATA_CATEGORIES } from "@/lib/trust/types";

import { makeInputs } from "./_factories";

describe("deriveStorageTransparency", () => {
  it("returns 8 records — one per DATA_CATEGORY", () => {
    const inputs = makeInputs();
    const bundle = deriveStorageTransparency(inputs);
    expect(bundle.records.length).toBe(DATA_CATEGORIES.length);
  });

  it("counts encrypted categories correctly", () => {
    const inputs = makeInputs();
    const bundle = deriveStorageTransparency(inputs);
    // 7 categories are encrypted (stored in encrypted_cloud);
    // 1 (ai_interactions) is local-only; cloud_count = encrypted categories.
    expect(bundle.encrypted_count).toBe(7);
    expect(bundle.cloud_count).toBe(7);
    expect(bundle.local_count).toBe(1);
  });

  it("renders total_size_label as a human label (no raw bytes)", () => {
    const inputs = makeInputs();
    const bundle = deriveStorageTransparency(inputs);
    expect(bundle.total_size_label).toMatch(/about/);
  });
});
