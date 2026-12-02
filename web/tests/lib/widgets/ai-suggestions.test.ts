/**
 * Orovi — AI workspace suggestion tests.
 *
 * Confirms:
 *   - The classifier picks each preset for a curated prompt.
 *   - The pipeline yields a draft whose widgets all reference
 *     registered kinds.
 *   - Custom override honours the caller's name + kind list.
 *   - Adaptation recommendations only flag visible widgets.
 */

import { describe, expect, it } from "vitest";

import {
  buildCustomWorkspaceDraft,
  buildWorkspaceDraft,
  classifyPrompt,
  deriveAdaptations,
} from "@/lib/widgets/ai-suggestions";
import { registeredKinds } from "@/lib/widgets/registry";
import type { WidgetInstance } from "@/lib/widgets/types";

describe("widgets/ai-suggestions", () => {
  it("classifier recognises each preset's seed phrasing", () => {
    expect(classifyPrompt("Create a morning dashboard")).toBe("morning");
    expect(classifyPrompt("Help me focus with deep work")).toBe("deep_work");
    expect(classifyPrompt("Build me a study dashboard")).toBe("study");
    expect(classifyPrompt("I want a startup workspace")).toBe("business");
    expect(classifyPrompt("Make a creative dashboard")).toBe("creative");
    expect(classifyPrompt("Personal growth dashboard")).toBe(
      "personal_growth",
    );
  });

  it("classifier falls back to personal_growth on empty / off-topic input", () => {
    expect(classifyPrompt("")).toBe("personal_growth");
    expect(classifyPrompt("asdfqwerty")).toBe("personal_growth");
  });

  it("buildWorkspaceDraft rows all reference registered kinds", () => {
    const kindSet = new Set(registeredKinds());
    for (const prompt of [
      "Create a morning dashboard",
      "Build me a study dashboard",
      "I want a startup workspace",
      "Make a creative dashboard",
      "Personal growth dashboard",
    ]) {
      const draft = buildWorkspaceDraft(prompt);
      for (const widget of draft.widgets) {
        expect(kindSet.has(widget.kind)).toBe(true);
      }
    }
  });

  it("buildWorkspaceDraft caps widget count and never collides preset defaults", () => {
    const draft = buildWorkspaceDraft("Build a startup workspace");
    expect(draft.widgets.length).toBeGreaterThan(0);
    expect(draft.widgets.length).toBeLessThanOrEqual(12);
    const ids = new Set<string>();
    for (const widget of draft.widgets) {
      expect(ids.has(widget.id)).toBe(false);
      ids.add(widget.id);
    }
  });

  it("buildCustomWorkspaceDraft honours the caller's name + kinds", () => {
    const draft = buildCustomWorkspaceDraft("  My Lab  ", [
      "ai_insight",
      "ghost_kind",
      "today_focus",
    ]);
    expect(draft.name).toBe("My Lab");
    expect(draft.preset).toBe("custom");
    expect(draft.widgets.map((w) => w.kind)).toEqual([
      "ai_insight",
      "today_focus",
    ]);
  });

  it("deriveAdaptations returns empty for an interactively-engaged set", () => {
    const widgetIds = ["w-1", "w-2", "w-3"];
    const widgets: WidgetInstance[] = widgetIds.map((id, i) => ({
      id,
      kind: "today_focus",
      size: "standard",
      priority: "normal",
      position: { col: 0, width: 6, height: 2 },
      hidden: false,
      ...(i === 2 ? { hidden: true } : {}),
    }));
    const out = deriveAdaptations({
      recentInteractions: widgetIds.slice(0, 2),
      widgets,
      windowDays: 30,
    });
    // Visible widgets covered by recent interactions → no stale flag.
    expect(out).toEqual([]);
  });

  it("deriveAdaptations flags widgets not in the recent set", () => {
    const widgets: WidgetInstance[] = [
      {
        id: "w-active",
        kind: "today_focus",
        size: "standard",
        priority: "normal",
        position: { col: 0, width: 6, height: 2 },
        hidden: false,
      },
      {
        id: "w-quiet",
        kind: "ai_insight",
        size: "standard",
        priority: "normal",
        position: { col: 0, width: 6, height: 2 },
        hidden: false,
      },
    ];
    const out = deriveAdaptations({
      recentInteractions: ["w-active"],
      widgets,
      windowDays: 30,
    });
    expect(out.map((rec) => rec.widgetId)).toEqual(["w-quiet"]);
  });
});
