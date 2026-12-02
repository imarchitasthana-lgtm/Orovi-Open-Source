/**
 * Orovi — Streamed AI suggestion tests.
 *
 * Pins the consumer contract:
 *   - Events are emitted in canonical order (preset, name, subhead,
 *     widgets..., complete).
 *   - Complete event carries the full WorkspaceDraft.
 *   - AbortSignal cancels mid-stream deterministically.
 *   - delayMsPerEvent=0 collapses to instant emission.
 */

import { describe, expect, it, vi } from "vitest";

import { buildWorkspaceDraftStream } from "@/lib/widgets/ai-suggestions-stream";

async function collect(
  prompt: string,
  options: { signal?: AbortSignal; delayMsPerEvent?: number } = {},
) {
  const out: unknown[] = [];
  for await (const event of buildWorkspaceDraftStream(prompt, options)) {
    out.push(event);
  }
  return out as Array<
    | { type: "preset"; preset: string }
    | { type: "name"; name: string }
    | { type: "subhead"; subhead: string }
    | {
        type: "widget";
        widget: { id: string; kind: string };
        index: number;
        total: number;
      }
    | { type: "complete"; draft: { widgets: { id: string }[] } }
  >;
}

describe("widgets/ai-suggestions-stream", () => {
  it("emits preset, name, subhead, widgets, complete in canonical order", async () => {
    const events = await collect("Create a morning dashboard", {
      delayMsPerEvent: 0,
    });
    const types = events.map((e) => e.type);
    expect(types[0]).toBe("preset");
    expect(types).toContain("name");
    expect(types).toContain("subhead");
    expect(types.filter((t) => t === "widget").length).toBeGreaterThan(0);
    expect(types[types.length - 1]).toBe("complete");
  });

  it("complete event carries the full WorkspaceDraft", async () => {
    const events = await collect("Create a study dashboard", {
      delayMsPerEvent: 0,
    });
    const complete = events.find((e) => e.type === "complete");
    expect(complete).toBeDefined();
    if (complete?.type !== "complete") return;
    expect(complete.draft.widgets.length).toBeGreaterThan(0);
  });

  it("preset event reflects the classifier decision", async () => {
    const events = await collect("Build a startup workspace", {
      delayMsPerEvent: 0,
    });
    const preset = events.find((e) => e.type === "preset") as
      | { type: "preset"; preset: string }
      | undefined;
    expect(preset?.preset).toBe("business");
  });

  it("abort-signal stops the stream mid-flight", async () => {
    const controller = new AbortController();
    const eventsPromise = collect("Create a study dashboard", {
      delayMsPerEvent: 30,
      signal: controller.signal,
    });
    // Cancel before the stream finishes its widget cadence.
    setTimeout(() => controller.abort(), 5);
    const events = await eventsPromise;
    // After abort, no `complete` may follow unless it had already
    // been emitted. We assert the stream drop is observable.
    const hasComplete = events.some((e) => e.type === "complete");
    expect(hasComplete).toBe(false);
  });

  it("widget events include a stable index + total", async () => {
    const events = await collect("Create a morning dashboard", {
      delayMsPerEvent: 0,
    });
    const widgetEvents = events.filter(
      (e) => e.type === "widget",
    ) as Array<{ type: "widget"; index: number; total: number }>;
    for (let i = 0; i < widgetEvents.length; i++) {
      expect(widgetEvents[i]?.index).toBe(i);
      expect(widgetEvents[i]?.total).toBe(widgetEvents.length);
    }
  });

  it("delayMsPerEvent=0 still resolves deterministically", async () => {
    vi.useFakeTimers();
    try {
      const events = await collect("Create a morning dashboard", {
        delayMsPerEvent: 0,
      });
      expect(events.length).toBeGreaterThan(0);
    } finally {
      vi.useRealTimers();
    }
  });
});
