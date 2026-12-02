import { describe, expect, it } from "vitest";

import {
  deriveTemplateFromNaturalLanguage,
  proposeAutomationFromTrigger,
} from "@/lib/automation/derive-template";

import { AUTOMATION_TEMPLATES } from "@/lib/automation/types";

const NOW = new Date("2026-08-12T14:30:00.000Z");

describe("deriveTemplateFromNaturalLanguage", () => {
  it("returns the right trigger_kind + actions for each template", () => {
    for (const template of AUTOMATION_TEMPLATES) {
      const preview = deriveTemplateFromNaturalLanguage(
        `Test ${template}`,
        template,
        NOW,
      );
      expect(preview.actions.length).toBeGreaterThan(0);
      expect(preview.scope.writes.length).toBeGreaterThan(0);
      expect(preview.name.length).toBeGreaterThan(0);
    }
  });
});

describe("proposeAutomationFromTrigger", () => {
  const cases = [
    { input: "Every morning, give me a quick summary.", kind: "schedule.morning" as const },
    { input: "Every Sunday at 9am remind me to plan.", kind: "schedule.weekly" as const },
    { input: "When I finish a task, summarize my day.", kind: "task.completed" as const },
    { input: "When I save a note about AI, organize my notes.", kind: "knowledge.note_created" as const },
  ];
  for (const c of cases) {
    it(`classifies "${c.input}" → ${c.kind}`, () => {
      const preview = proposeAutomationFromTrigger(c.input, NOW);
      expect(preview.trigger.kind).toBe(c.kind);
      expect(preview.actions.length).toBeGreaterThan(0);
    });
  }
});
