import { describe, expect, it } from "vitest";

import {
  deriveAppliedTemplate,
  isKnownTemplate,
  listCatalogBlueprints,
} from "@/lib/projects";

import { makeTemplatesInputs } from "./_factories";

describe("deriveAppliedTemplate", () => {
  it("returns the catalog blueprint for startup_launch", () => {
    const out = deriveAppliedTemplate(makeTemplatesInputs({ template: "startup_launch" }));
    expect(out.milestones.length).toBeGreaterThan(0);
    expect(out.tasks.length).toBeGreaterThan(0);
  });

  it("title_suggestion falls back to label when no user_prompt", () => {
    const out = deriveAppliedTemplate(makeTemplatesInputs({ template: "study_plan", user_prompt: null }));
    expect(out.title_suggestion.length).toBeGreaterThan(0);
  });

  it("title_suggestion captures user_prompt and capitalizes first letter", () => {
    const out = deriveAppliedTemplate(
      makeTemplatesInputs({ template: "creative_project", user_prompt: "build a ceramic mug" }),
    );
    expect(out.title_suggestion).toMatch(/^[A-Z]/);
    expect(out.title_suggestion.toLowerCase()).toContain("ceramic mug");
  });

  it("strips polars ('i want to', trailing punctuation)", () => {
    const out = deriveAppliedTemplate(
      makeTemplatesInputs({ template: "creative_project", user_prompt: "I want to paint a mural!" }),
    );
    expect(out.title_suggestion.toLowerCase()).not.toContain("i want to");
    expect(out.title_suggestion.endsWith("!")).toBe(false);
  });

  it("motivation_prompt is non-empty for every template", () => {
    const templates = listCatalogBlueprints().map((b) => b.kind);
    for (const kind of templates) {
      const out = deriveAppliedTemplate({ template: kind, as_of: "2026-08-13T09:00:00Z" });
      expect(out.motivation_prompt.length).toBeGreaterThan(0);
    }
  });

  it("custom template returns an empty milestone blueprint but one starter task", () => {
    const out = deriveAppliedTemplate(makeTemplatesInputs({ template: "custom" }));
    expect(out.milestones).toHaveLength(0);
    expect(out.tasks.length).toBe(1);
  });

  it("listCatalogBlueprints returns 9 templates", () => {
    expect(listCatalogBlueprints().length).toBe(9);
  });

  it("isKnownTemplate narrows correctly", () => {
    expect(isKnownTemplate("startup_launch")).toBe(true);
    expect(isKnownTemplate("does_not_exist")).toBe(false);
  });
});
