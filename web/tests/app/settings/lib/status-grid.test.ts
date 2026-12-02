import { describe, it, expect } from "vitest";

import { deriveStatusTiles, type StatusTileInputs } from "@/app/(app)/settings/lib/status-grid";

const SAMPLE_STATUS_INPUTS: StatusTileInputs = {
  isOnline: true,
  isLocalModel: true,
  communicationLabel: "Concise",
  planningLabel: "Structured",
  notesCount: 24,
  collectionsCount: 6,
  lastSyncIso: "2026-07-29T08:42:00Z",
  deviceKind: "desktop",
};

const OFFLINE_INPUTS: StatusTileInputs = {
  ...SAMPLE_STATUS_INPUTS,
  isOnline: false,
};

const CLOUD_INPUTS: StatusTileInputs = {
  ...SAMPLE_STATUS_INPUTS,
  isLocalModel: false,
};

describe("settings/lib/status-grid", () => {
  it("returns exactly 4 tiles in canonical order", () => {
    const tiles = deriveStatusTiles(SAMPLE_STATUS_INPUTS);
    expect(tiles).toHaveLength(4);
    expect(tiles.map((t) => t.key)).toEqual(["ai_core", "sync", "storage", "this_device"]);
  });

  it("configuration does not imply healthy AI", () => {
    const ai = deriveStatusTiles(SAMPLE_STATUS_INPUTS).find((t) => t.key === "ai_core");
    expect(ai?.tone).toBe("info");
    expect(ai?.value).toContain("Local");
  });

  it("Info tone on AI when only the cloud model is active", () => {
    const ai = deriveStatusTiles(CLOUD_INPUTS).find((t) => t.key === "ai_core");
    expect(ai?.tone).toBe("info");
    expect(ai?.value).toContain("Cloud");
  });

  it("browser online does not imply healthy sync", () => {
    const sync = deriveStatusTiles(SAMPLE_STATUS_INPUTS).find((t) => t.key === "sync");
    expect(sync?.value).toBe("Browser online");
    expect(sync?.tone).toBe("info");
  });

  it("Sync tile is Offline/Attention when offline", () => {
    const sync = deriveStatusTiles(OFFLINE_INPUTS).find((t) => t.key === "sync");
    expect(sync?.value).toBe("Offline");
    expect(sync?.tone).toBe("attention");
  });

  it("This-device tile reflects the device kind label", () => {
    const desktop = deriveStatusTiles({
      ...SAMPLE_STATUS_INPUTS,
      deviceKind: "desktop",
    }).find((t) => t.key === "this_device");
    expect(desktop?.value).toBe("Desktop");

    const phone = deriveStatusTiles({
      ...SAMPLE_STATUS_INPUTS,
      deviceKind: "phone",
    }).find((t) => t.key === "this_device");
    expect(phone?.value).toBe("Phone");

    const tablet = deriveStatusTiles({
      ...SAMPLE_STATUS_INPUTS,
      deviceKind: "tablet",
    }).find((t) => t.key === "this_device");
    expect(tablet?.value).toBe("Tablet");
  });

  it("every tile carries a non-empty href into the matching surface", () => {
    const tiles = deriveStatusTiles(SAMPLE_STATUS_INPUTS);
    for (const tile of tiles) {
      expect(tile.href).toMatch(/^\/settings\//);
    }
  });
});
