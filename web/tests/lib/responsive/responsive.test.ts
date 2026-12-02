/**
 * Orovi — `web/lib/responsive` rolled-up tests.
 *
 * Covers the new 13th-meta-layer additions:
 *   - capabilities.ts (CapabilityProfile + snapshot)
 *   - derivers/derive-adaptive-shell.ts (CapabilityPack + table)
 *   - devices.ts extensions (7-bucket surface + orientation2 + shape)
 *
 * Each block pins the design contract; the dispatchers and
 * primitives reuse these via the types module.
 */

import { describe, expect, it } from "vitest";

import {
  CAPABILITY_PROFILES,
  DEVICE_SURFACE_PROFILES,
  PANE_KINDS,
  applyCapabilityBias,
  deriveAdaptiveShellShape,
  deriveCapabilityPack,
  deriveCapabilityProfile,
  deriveCapabilitySnapshot,
  orientation2FromSize,
  profileFromWidth,
  surfaceFromSize,
  surfaceFromWidth,
  SURFACE_TO_PROFILE,
} from "@/lib/responsive";

// Fixtures are NOT re-exported from the barrel (per
// web/lib/responsive/index.ts). Import directly from the
// fixtures file.
import {
  SAMPLE_CAPABILITY_SNAPSHOTS,
  SAMPLE_SURFACE_FIXTURES,
} from "@/lib/responsive/fixtures";

describe("surface classification (7-bucket)", () => {
  it("buckets are stable run-to-run", () => {
    expect(DEVICE_SURFACE_PROFILES.length).toBe(7);
    expect(DEVICE_SURFACE_PROFILES).toEqual([
      "phone_small",
      "phone_large",
      "tablet_portrait",
      "tablet_landscape",
      "laptop",
      "desktop",
      "ultrawide",
    ]);
  });

  it("classifies width into the expected bucket", () => {
    expect(surfaceFromWidth(0)).toBe("phone_small");
    expect(surfaceFromWidth(359)).toBe("phone_small");
    expect(surfaceFromWidth(360)).toBe("phone_large");
    expect(surfaceFromWidth(639)).toBe("phone_large");
    expect(surfaceFromWidth(1023)).toBe("phone_large");
    expect(surfaceFromWidth(1024)).toBe("tablet_landscape");
    expect(surfaceFromWidth(1279)).toBe("tablet_landscape");
    expect(surfaceFromWidth(1280)).toBe("laptop");
    expect(surfaceFromWidth(1439)).toBe("laptop");
    // 1440 is the canonical MacBook Pro 13" width — still laptop.
    expect(surfaceFromWidth(1440)).toBe("laptop");
    expect(surfaceFromWidth(1441)).toBe("desktop");
    expect(surfaceFromWidth(1919)).toBe("desktop");
    expect(surfaceFromWidth(1920)).toBe("ultrawide");
    expect(surfaceFromWidth(3840)).toBe("ultrawide");
  });

  it("breaks ties via orientation — narrow tablet stays tablet_portrait", () => {
    expect(surfaceFromSize(900, 1200)).toBe("tablet_portrait");
    expect(surfaceFromSize(1200, 900)).toBe("tablet_landscape");
    expect(surfaceFromSize(390, 844)).toBe("phone_large");
  });

  it("square foldables classify as their width bucket with orientation=square", () => {
    expect(orientation2FromSize(800, 800)).toBe("square");
    // 850×800 → max/min = 1.0625 ≥ 1.05 → wide side wins → landscape.
    expect(orientation2FromSize(850, 800)).toBe("landscape");
    // 800×850 → max/min = 1.0625 ≥ 1.05 → tall side wins → portrait.
    expect(orientation2FromSize(800, 850)).toBe("portrait");
    expect(orientation2FromSize(390, 844)).toBe("portrait");
    expect(orientation2FromSize(844, 390)).toBe("landscape");
  });
});

describe("profile (3-bucket) — kept consistent with surface", () => {
  it("profileFromWidth is total over the bucket thresholds", () => {
    expect(profileFromWidth(0)).toBe("mobile");
    expect(profileFromWidth(800)).toBe("mobile");
    expect(profileFromWidth(1100)).toBe("tablet");
    expect(profileFromWidth(1440)).toBe("desktop");
    expect(profileFromWidth(3840)).toBe("desktop");
  });

  it("surface → profile mapping covers every bucket", () => {
    expect(SURFACE_TO_PROFILE.phone_small).toBe("mobile");
    expect(SURFACE_TO_PROFILE.phone_large).toBe("mobile");
    expect(SURFACE_TO_PROFILE.tablet_portrait).toBe("tablet");
    expect(SURFACE_TO_PROFILE.tablet_landscape).toBe("tablet");
    expect(SURFACE_TO_PROFILE.laptop).toBe("desktop");
    expect(SURFACE_TO_PROFILE.desktop).toBe("desktop");
    expect(SURFACE_TO_PROFILE.ultrawide).toBe("desktop");
  });
});

describe("capability profile deriver", () => {
  it("derives the closed set of capability profiles", () => {
    expect(CAPABILITY_PROFILES.length).toBe(4);
    expect(CAPABILITY_PROFILES).toEqual([
      "touch_primary",
      "precision_primary",
      "stylus_primary",
      "hybrid",
    ]);
  });

  it("phones are touch_primary", () => {
    expect(deriveCapabilityProfile({ coarse: true, canHover: false, anyHover: false })).toBe(
      "touch_primary",
    );
  });

  it("stylus: coarse + no hover + any-hover present is stylus_primary", () => {
    expect(deriveCapabilityProfile({ coarse: true, canHover: false, anyHover: true })).toBe(
      "stylus_primary",
    );
  });

  it("precision: fine + hover is precision_primary", () => {
    expect(deriveCapabilityProfile({ coarse: false, canHover: true, anyHover: true })).toBe(
      "precision_primary",
    );
  });

  it("hybrid: coarse + hover (iPad + Magic Keyboard)", () => {
    expect(deriveCapabilityProfile({ coarse: true, canHover: true, anyHover: true })).toBe(
      "hybrid",
    );
  });

  it("default fallback is precision_primary (so a malformed UA never lands on touch)", () => {
    expect(deriveCapabilityProfile({ coarse: false, canHover: false, anyHover: false })).toBe(
      "precision_primary",
    );
  });

  it("snapshot is total and exhaustively typed", () => {
    const snap = deriveCapabilitySnapshot({
      coarse: true,
      canHover: false,
      anyFine: false,
      anyHover: false,
      reducedMotion: true,
      standalone: false,
    });
    expect(snap.profile).toBe("touch_primary");
    expect(snap.reducedMotion).toBe(true);
  });
});

describe("fixture alignment", () => {
  it("every SAMPLE_SURFACE_FIXTURES entry maps to its declared surface", () => {
    for (const f of SAMPLE_SURFACE_FIXTURES) {
      expect(surfaceFromSize(f.widthPx, f.heightPx)).toBe(f.surface);
    }
  });

  it("every SAMPLE_SURFACE_FIXTURES entry has a capability snapshot", () => {
    for (const f of SAMPLE_SURFACE_FIXTURES) {
      const cap = SAMPLE_CAPABILITY_SNAPSHOTS[f.surface];
      expect(cap.profile).toBe(f.capability);
    }
  });
});

describe("adaptive shell shape", () => {
  it("phone surfaces map to single_column or two_column_compact", () => {
    expect(deriveAdaptiveShellShape({ surface: "phone_small", orientation: "portrait" })).toBe(
      "single_column",
    );
    expect(deriveAdaptiveShellShape({ surface: "phone_large", orientation: "portrait" })).toBe(
      "single_column",
    );
    expect(deriveAdaptiveShellShape({ surface: "phone_large", orientation: "landscape" })).toBe(
      "two_column_compact",
    );
  });

  it("tablet surfaces split across orientation", () => {
    expect(deriveAdaptiveShellShape({ surface: "tablet_portrait", orientation: "portrait" })).toBe(
      "two_column",
    );
    expect(deriveAdaptiveShellShape({ surface: "tablet_landscape", orientation: "landscape" })).toBe(
      "three_panel",
    );
  });

  it("laptop surfaces use three_panel + master_detail", () => {
    expect(deriveAdaptiveShellShape({ surface: "laptop", orientation: "landscape" })).toBe(
      "three_panel",
    );
    expect(deriveAdaptiveShellShape({ surface: "desktop", orientation: "landscape" })).toBe(
      "master_detail",
    );
  });

  it("ultrawide surfaces use command_center", () => {
    expect(deriveAdaptiveShellShape({ surface: "ultrawide", orientation: "landscape" })).toBe(
      "command_center",
    );
  });

  it("precision capability biases the shell wider", () => {
    expect(applyCapabilityBias("two_column_compact", "precision_primary")).toBe("two_column");
    expect(applyCapabilityBias("two_column", "precision_primary")).toBe("three_panel");
    expect(applyCapabilityBias("single_column", "precision_primary")).toBe("single_column");
    expect(applyCapabilityBias("two_column", "touch_primary")).toBe("two_column");
    expect(applyCapabilityBias("two_column", "hybrid")).toBe("two_column");
  });
});

describe("deriveCapabilityPack (closed pane table)", () => {
  it("returns full pane mapping for every shell shape", () => {
    const pack = deriveCapabilityPack({
      surface: "desktop",
      orientation: "landscape",
      capability: "precision_primary",
    });
    expect(pack.shape).toBe("master_detail");
    expect(pack.panesVisible.navigation).toBe(true);
    expect(pack.panesVisible.primary).toBe(true);
    expect(pack.panesVisible.ai_panel).toBe(true);
    expect(pack.panesVisible.sub_detail).toBe(true);
    expect(pack.panesVisible.ambient_analytics).toBe(false);
    expect(pack.panesVisible.command_strip).toBe(false);
    expect(pack.panesColumns.navigation).toBeGreaterThan(0);
    expect(pack.panesColumns.primary).toBeGreaterThan(0);
  });

  it("single_column hides every non-primary pane", () => {
    const pack = deriveCapabilityPack({
      surface: "phone_large",
      orientation: "portrait",
      capability: "touch_primary",
    });
    expect(pack.shape).toBe("single_column");
    for (const k of PANE_KINDS) {
      if (k === "primary") {
        expect(pack.panesVisible[k]).toBe(true);
      } else {
        expect(pack.panesVisible[k]).toBe(false);
      }
    }
  });

  it("command_center enables every pane (ultrawide)", () => {
    const pack = deriveCapabilityPack({
      surface: "ultrawide",
      orientation: "landscape",
      capability: "precision_primary",
    });
    expect(pack.shape).toBe("command_center");
    for (const k of PANE_KINDS) {
      expect(pack.panesVisible[k]).toBe(true);
    }
  });

  it("column tracks are bounded — every visible pane contributes a positive integer", () => {
    const surfaces = [
      "phone_small",
      "phone_large",
      "tablet_portrait",
      "tablet_landscape",
      "laptop",
      "desktop",
      "ultrawide",
    ] as const;
    for (const surface of surfaces) {
      const pack = deriveCapabilityPack({
        surface,
        orientation: surface.includes("phone") || surface === "tablet_portrait" ? "portrait" : "landscape",
        capability: surface.includes("phone") || surface.startsWith("tablet") ? "touch_primary" : "precision_primary",
      });
      for (const k of PANE_KINDS) {
        if (pack.panesVisible[k]) {
          expect(pack.panesColumns[k]).toBeGreaterThan(0);
          expect(pack.panesColumns[k]).toBeLessThanOrEqual(12);
        } else {
          expect(pack.panesColumns[k]).toBe(0);
        }
      }
    }
  });
});
