/**
 * Orovi — projects / `derive-empty-state.ts`.
 *
 * Pure mapper. Three buckets:
 *   - 0                   → `no_project`
 *   - 1                   → `first_project`
 *   - ≥2                  → `multi_project`
 *
 * Copy lives in `SAMPLE_EMPTY_STATES` (fixtures.ts). The composer
 * tailors `body` based on `projects_total` so an announcement of
 *   "9 projects" feels different from "1 project".
 */

import { SAMPLE_EMPTY_STATES } from "./fixtures";
import type { EmptyVariant, ProjectEmptyState } from "./types";

export interface DeriveProjectEmptyStateInputs {
  projects_total: number;
}

const NO_PROJECT_THRESHOLD = 1;
const FIRST_PROJECT_THRESHOLD = 2;

export function deriveProjectEmptyState(
  inputs: DeriveProjectEmptyStateInputs,
): ProjectEmptyState {
  const variant = variantFor(inputs.projects_total);
  const template = SAMPLE_EMPTY_STATES[variant];
  return {
    variant: template.variant,
    headline: template.headline,
    body: bodyFor(variant, inputs.projects_total, template.body),
    primary_cta: template.primary_cta,
    secondary_cta: template.secondary_cta,
    projects_total: inputs.projects_total,
  };
}

export function variantFor(projectsTotal: number): EmptyVariant {
  const safe = Math.max(0, Math.floor(projectsTotal));
  if (safe < NO_PROJECT_THRESHOLD) return "no_project";
  if (safe < FIRST_PROJECT_THRESHOLD) return "first_project";
  return "multi_project";
}

function bodyFor(
  variant: EmptyVariant,
  projectsTotal: number,
  base: string,
): string {
  switch (variant) {
    case "no_project":
      return base;
    case "first_project":
      return `${base} (${projectsTotal} project drafted.)`;
    case "multi_project":
      return `${base} (${projectsTotal} projects live.)`;
  }
}

/** Test-only export. */
export const __testables = {
  deriveProjectEmptyState,
  variantFor,
  bodyFor,
  NO_PROJECT_THRESHOLD,
  FIRST_PROJECT_THRESHOLD,
};
