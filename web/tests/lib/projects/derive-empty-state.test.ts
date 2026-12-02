import { describe, expect, it } from "vitest";

import {
  deriveProjectEmptyState,
  emptyStateInternals,
} from "@/lib/projects";

import { makeEmptyStateInputs } from "./_factories";

describe("deriveProjectEmptyState", () => {
  it("returns no_project for projects_total < 1", () => {
    const out = deriveProjectEmptyState(makeEmptyStateInputs({ projects_total: 0 }));
    expect(out.variant).toBe("no_project");
    expect(emptyStateInternals.variantFor(0)).toBe("no_project");
  });

  it("returns first_project for projects_total === 1", () => {
    const out = deriveProjectEmptyState(makeEmptyStateInputs({ projects_total: 1 }));
    expect(out.variant).toBe("first_project");
  });

  it("returns multi_project for projects_total >= 2", () => {
    const out = deriveProjectEmptyState(makeEmptyStateInputs({ projects_total: 4 }));
    expect(out.variant).toBe("multi_project");
    expect(emptyStateInternals.variantFor(99)).toBe("multi_project");
  });

  it("treats negative projects_total as 0 for safety", () => {
    const out = deriveProjectEmptyState(makeEmptyStateInputs({ projects_total: -5 }));
    expect(out.variant).toBe("no_project");
  });

  it("preserves the primary_cta href from the variant template", () => {
    const out = deriveProjectEmptyState(makeEmptyStateInputs({ projects_total: 0 }));
    expect(out.primary_cta.href).toBe("/projects/new");
  });

  it("body expresses projects_total in the body text", () => {
    const out = deriveProjectEmptyState(makeEmptyStateInputs({ projects_total: 5 }));
    expect(out.body).toMatch(/5 projects/);
  });
});
