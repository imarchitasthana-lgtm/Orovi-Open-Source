import { describe, expect, it } from "vitest";

import { deriveMemoryTransparency } from "@/lib/trust/derive-memory-transparency";

import { TRUST_TEST_FIXTURE_NOW, makeInputs, makeMemory, testIsoOffset } from "./_factories";

const NOW = new Date(TRUST_TEST_FIXTURE_NOW);

describe("deriveMemoryTransparency", () => {
  it("returns 0 prune count when every memory is fresh", () => {
    const inputs = makeInputs({
      memories: [
        makeMemory({
          created_at_iso: testIsoOffset(-24 * 5),
          retention_until_iso: testIsoOffset(24 * 360),
        }),
      ],
    });
    const view = deriveMemoryTransparency(inputs, NOW);
    expect(view.prune_count).toBe(0);
    expect(view.total_count).toBe(1);
  });

  it("prunes open memories older than 90 days", () => {
    const inputs = makeInputs({
      memories: [
        makeMemory({
          id: "stale-1",
          status: "open",
          created_at_iso: testIsoOffset(-24 * 120),
          retention_until_iso: testIsoOffset(24 * 245),
        }),
      ],
    });
    const view = deriveMemoryTransparency(inputs, NOW);
    expect(view.prune_count).toBe(1);
  });

  it("falls back to a 365-day retention horizon when none is set", () => {
    const inputs = makeInputs({
      memories: [
        makeMemory({ retention_until_iso: null }),
      ],
    });
    const view = deriveMemoryTransparency(inputs, NOW);
    expect(view.retention_until_iso).not.toBeNull();
  });
});
