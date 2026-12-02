/**
 * Orovi — projects / `derive-templates.ts`.
 *
 * Pure composer for `AppliedProjectTemplate`. Looks up the
 * `TEMPLATE_CATALOG` entry and adjusts the title_suggestion
 * against an optional user prompt. Never imports other derivers.
 */

import { TEMPLATE_CATALOG } from "./fixtures";
import {
  PROJECTS_FIXTURE_NOW,
  type AppliedProjectTemplate,
  type ProjectStatus,
  type ProjectTemplateBlueprint,
  type ProjectTemplateKind,
} from "./types";

export interface DeriveTemplatesInputs {
  template: ProjectTemplateKind;
  /** Optional natural-language input from the user (one sentence). */
  user_prompt?: string | null;
  /** Optional anchor for `generated_at`. Default = pinned fixture. */
  as_of?: string;
  /** Optional project-status override (default "planning"). */
  status?: ProjectStatus;
}

export function deriveAppliedTemplate(
  inputs: DeriveTemplatesInputs,
): AppliedProjectTemplate {
  const blueprint: ProjectTemplateBlueprint =
    TEMPLATE_CATALOG[inputs.template];
  const as_of = inputs.as_of ?? PROJECTS_FIXTURE_NOW;
  const user_prompt = inputs.user_prompt?.trim() ?? "";

  const title_suggestion =
    titleForPrompt(blueprint, user_prompt, inputs.template);
  const motivation_prompt = composeMotivationPrompt(inputs.template, user_prompt);

  return {
    template: inputs.template,
    title_suggestion,
    motivation_prompt,
    milestones: blueprint.milestones,
    tasks: blueprint.tasks,
    generated_at: as_of,
  };
}

function titleForPrompt(
  blueprint: ProjectTemplateBlueprint,
  prompt: string,
  template: ProjectTemplateKind,
): string {
  const fallback = labelForTemplate(template);
  if (!prompt) return fallback;
  // Heuristic — pull the first phrase that looks like a noun phrase.
  // Examples:
  //   "launch my podcast app" => "Launch my podcast app"
  //   "study for the biology midterm"  => "Biology midterm study"
  const cleaned = prompt
    .replace(/^(i want to|i'm|let me|let's|please)/i, "")
    .trim()
    .replace(/[?.!]+$/g, "")
    .trim();
  if (!cleaned) return fallback;
  // Capitalize first letter only.
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function composeMotivationPrompt(
  template: ProjectTemplateKind,
  prompt: string,
): string {
  switch (template) {
    case "startup_launch":
      return "Why does this product need to exist? In one sentence, who is it for and what does it unlock for them?";
    case "study_plan":
      return "Why does this study matter? In one sentence, what shifts when you pass?";
    case "research_project":
      return "What question are you trying to answer? What would change if you knew?";
    case "creative_project":
      return "Why is this worth making? What does it bring out in you?";
    case "habit_change":
      return "What does this habit move? In one sentence, what becomes easier?";
    case "learning_roadmap":
      return "Why are you studying this? What does it let you build or know?";
    case "trip_plan":
      return "Why this trip? What does the trip give you that home doesn't?";
    case "personal_event":
      return "Why is this gathering worth hosting? What does it honour?";
    case "custom":
      return "Why does this matter now?";
  }
}

/** Test-only export. */
export const __testables = {
  deriveAppliedTemplate,
  titleForPrompt,
  composeMotivationPrompt,
};

// Convenience: enumerate templates the user can apply.
export function listCatalogBlueprints(): ProjectTemplateBlueprint[] {
  return Object.values(TEMPLATE_CATALOG);
}

/** Convenience: is the template kind known? */
export function isKnownTemplate(value: string): value is ProjectTemplateKind {
  return value in TEMPLATE_CATALOG;
}

function labelForTemplate(template: ProjectTemplateKind): string {
  switch (template) {
    case "startup_launch":
      return "Launch the studio";
    case "study_plan":
      return "Pass the exam";
    case "research_project":
      return "Run the study";
    case "creative_project":
      return "Make the thing";
    case "habit_change":
      return "Anchor the habit";
    case "learning_roadmap":
      return "Map the road";
    case "trip_plan":
      return "Plan the trip";
    case "personal_event":
      return "Hold the event";
    case "custom":
      return "Plan from scratch";
  }
}

// Reach-through so tests can interrogate the catalog without diving into fixtures.
export const __TEMPLATE_CATALOG = TEMPLATE_CATALOG;

/** Reach-through for tests; tiny list of every template titles to verify. */
export const __TEMPLATE_BLUEPRINT_TITLES: readonly string[] = listCatalogBlueprints().flatMap(
  (b) => b.milestones.map((m) => m.title),
);
