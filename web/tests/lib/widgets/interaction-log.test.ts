/**
 * Orovi — Interaction log tests.
 *
 * Pins the storage discipline:
 *   - recordInteraction coalesces within a 250ms window so repeated
 *     clicks don't bloat the log.
 *   - pruneInteractionLog drops entries older than the retention
 *     window (90 days).
 *   - deriveAdaptationsFromLog flags widgets absent from the recent
 *     set, skipping hidden widgets.
 *   - parseInteractionLog is corruption-safe.
 */

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  createEmptyInteractionLog,
  deriveAdaptationsFromLog,
  INTERACTION_LOG_RETENTION_DAYS,
  parseInteractionLog,
  pruneInteractionLog,
  recordInteraction,
} from "@/lib/widgets/interaction-log";
import type { WidgetInstance } from "@/lib/widgets/types";

function buildWidget(
  id: string,
  overrides: Partial<WidgetInstance> = {},
): WidgetInstance {
  return {
    id,
    kind: "today_focus",
    size: "standard",
    priority: "normal",
    position: { col: 0, width: 6, height: 2 },
    hidden: false,
    ...overrides,
  };
}

describe("widgets/interaction-log", () => {
  it("createEmptyInteractionLog returns schemaVersion-1 with empty entries", () => {
    const log = createEmptyInteractionLog();
    expect(log.entries).toEqual([]);
    expect(log.schemaVersion).toBe(1);
  });

  it("recordInteraction appends a new entry", () => {
    const log = createEmptyInteractionLog();
    const next = recordInteraction(log, {
      at: new Date().toISOString(),
      widgetId: "w-1",
      kind: "today_focus",
    });
    expect(next.entries).toHaveLength(1);
    expect(next.entries[0]?.widgetId).toBe("w-1");
  });

  it("recordInteraction coalesces within a 250ms window for the same widget", () => {
    const now = new Date("2026-04-01T12:00:00.000Z");
    const t0 = new Date(now.getTime()).toISOString();
    const t1 = new Date(now.getTime() + 100).toISOString();
    let log = createEmptyInteractionLog();
    log = recordInteraction(log, { at: t0, widgetId: "w-1" }, now);
    log = recordInteraction(log, { at: t1, widgetId: "w-1" }, now);
    expect(log.entries).toHaveLength(1);
  });

  it("recordInteraction keeps separate entries beyond the 250ms window", () => {
    const now = new Date("2026-04-01T12:00:00.000Z");
    const t0 = new Date(now.getTime()).toISOString();
    const t1 = new Date(now.getTime() + 600).toISOString();
    let log = createEmptyInteractionLog();
    log = recordInteraction(log, { at: t0, widgetId: "w-1" }, now);
    log = recordInteraction(log, { at: t1, widgetId: "w-1" }, now);
    expect(log.entries).toHaveLength(2);
  });

  it("recordInteraction caps the log at 512 entries", () => {
    let log = createEmptyInteractionLog();
    for (let i = 0; i < 600; i++) {
      log = recordInteraction(log, {
        at: new Date(2026, 3, 1, 0, 0, i).toISOString(),
        widgetId: `w-${i}`,
      });
    }
    expect(log.entries.length).toBeLessThanOrEqual(512);
  });

  it("pruneInteractionLog drops entries older than retention", () => {
    const now = new Date("2026-04-01T12:00:00.000Z");
    const old = new Date(
      now.getTime() - (INTERACTION_LOG_RETENTION_DAYS + 5) * 86400 * 1000,
    ).toISOString();
    const fresh = new Date(now.getTime() - 1000).toISOString();
    const log = {
      entries: [
        { at: old, widgetId: "w-old" },
        { at: fresh, widgetId: "w-fresh" },
      ],
      schemaVersion: 1,
    };
    const pruned = pruneInteractionLog(log, now);
    expect(pruned.entries.map((e) => e.widgetId)).toEqual(["w-fresh"]);
  });

  beforeEach(() => {
    if (typeof window !== "undefined") {
      window.localStorage.clear();
    }
  });
  afterEach(() => {
    if (typeof window !== "undefined") {
      window.localStorage.clear();
    }
  });

  it("parseInteractionLog returns empty on null", () => {
    expect(parseInteractionLog(null).entries).toEqual([]);
  });

  it("parseInteractionLog returns empty on corrupt JSON", () => {
    expect(parseInteractionLog("not-json").entries).toEqual([]);
  });

  it("parseInteractionLog filters out invalid entries", () => {
    const log = parseInteractionLog(
      JSON.stringify({
        entries: [
          { at: "2026-04-01", widgetId: "w-1" },
          { at: 42 as unknown as string, widgetId: "w-2" },
          { at: "2026-04-02", widgetId: 7 as unknown as string },
          { at: "2026-04-03", widgetId: "w-3" },
        ],
        schemaVersion: 1,
      }),
    );
    expect(log.entries.map((e) => e.widgetId)).toEqual(["w-1", "w-3"]);
  });

  it("deriveAdaptationsFromLog flags widgets absent from the recent set", () => {
    const widgets = [
      buildWidget("w-1"),
      buildWidget("w-2"),
      buildWidget("w-quiet", { hidden: true }),
    ];
    const out = deriveAdaptationsFromLog({
      recentInteractions: ["w-1", "w-2"],
      widgets,
      windowDays: 30,
    });
    expect(out.map((r) => r.widgetId)).toEqual([]);
  });

  it("deriveAdaptationsFromLog flags widgets not in recent when visible", () => {
    const widgets = [
      buildWidget("w-active"),
      buildWidget("w-quiet"),
    ];
    const out = deriveAdaptationsFromLog({
      recentInteractions: ["w-active"],
      widgets,
      windowDays: 30,
    });
    expect(out.map((r) => r.widgetId)).toEqual(["w-quiet"]);
  });
});
