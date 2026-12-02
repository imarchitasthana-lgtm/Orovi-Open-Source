/**
 * Orovi — AI workspace suggestions.
 *
 * The widget framework's "Build me a workspace" feature. A user
 * types freeform copy ("Create a study dashboard", "Build a
 * startup workspace"); the prompt classifier picks a
 * `WorkspacePreset` and the builder assembles a `WorkspaceDraft`
 * from the registry's `defaultFor` lists.
 *
 * Pure — no fetch, no I/O. Tested in
 * `web/tests/lib/widgets/ai-suggestions.test.ts`.
 *
 * Privacy: prompts never leave the framework. Network-bound
 * generation is intentionally out of scope for this layer; the
 * rules here are deterministic, fast, and honest about being a
 * template selection rather than a generative model.
 */

import { getWidgetDefinition, type WidgetDefinition } from "./registry";
import type { WidgetInstance, WidgetKind, WorkspacePreset } from "./types";

/* ---------------------------------------------------------------- *\
 * Prompt → preset classifier
 *
 * Tokenized keyword scoring with a closed-set seed list per preset.
 * The first preset whose cumulative score matches the input wins.
\* ---------------------------------------------------------------- */

const PRESET_KEYWORDS: Record<
  WorkspacePreset,
  { tokens: readonly string[]; weight: number }[]
> = {
  morning: [
    { tokens: ["morning", "today", "wake", "today's"], weight: 3 },
    { tokens: ["routine", "open", "fresh"], weight: 2 },
  ],
  deep_work: [
    { tokens: ["deep", "focus", "ship"], weight: 3 },
    { tokens: ["work", "block", "long", "deep-work", "flow"], weight: 2 },
  ],
  study: [
    { tokens: ["study", "learn", "school", "exam", "class"], weight: 3 },
    { tokens: ["course", "review", "notes", "test"], weight: 2 },
  ],
  business: [
    { tokens: ["business", "startup", "company", "launch"], weight: 3 },
    { tokens: ["sales", "marketing", "operations", "founder"], weight: 2 },
  ],
  creative: [
    { tokens: ["creative", "art", "design", "writing"], weight: 3 },
    { tokens: ["draw", "music", "photography", "video", "compose"], weight: 2 },
  ],
  personal_growth: [
    { tokens: ["growth", "habit", "reflect", "journal"], weight: 3 },
    { tokens: ["person", "balance", "self"], weight: 2 },
  ],
  custom: [],
};

const PRESET_PRIORITY: WorkspacePreset[] = [
  "morning",
  "deep_work",
  "study",
  "business",
  "creative",
  "personal_growth",
];

export function classifyPrompt(prompt: string): WorkspacePreset {
  const lower = prompt.trim().toLowerCase();
  if (!lower) return "personal_growth";

  let bestScore = 0;
  let best: WorkspacePreset = "personal_growth";

  for (const preset of PRESET_PRIORITY) {
    let score = 0;
    for (const rule of PRESET_KEYWORDS[preset]) {
      for (const token of rule.tokens) {
        // Word-boundary match: a token like `start` does NOT match
        // the substring inside `startup`. Prevents every "I want a
        // startup workspace" type prompt from scoring on morning's
        // ambiguous `start` token.
        const re = new RegExp(`\\b${escapeRegex(token)}\\b`);
        if (re.test(lower)) score += rule.weight;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = preset;
    }
  }

  return best;
}

function escapeRegex(token: string): string {
  return token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/* ---------------------------------------------------------------- *\
 * Workspace draft builder
 *
 * Given a preset (or a user-named override), assemble a list of
 * widget instances using the registry's `defaultFor` table. Width
 * ordering matches `defaultPosition.col` so the rendered layout
 * reads top-to-bottom in the order the registry declares them.
\* ---------------------------------------------------------------- */

export interface WorkspaceDraft {
  preset: WorkspacePreset;
  name: string;
  headline: string;
  subhead: string;
  widgets: WidgetInstance[];
}

export interface PromptContext {
  /** Optional display name stored against the new workspace. */
  name?: string;
  /** Today's ISO date — keeps the seed timestamp stable in tests. */
  now?: string;
}

const PRESET_COPY: Record<
  WorkspacePreset,
  { name: string; headline: string; subhead: string }
> = {
  morning: {
    name: "Morning",
    headline: "Open the day with intent.",
    subhead:
      "A calm summary of what matters most — designed to be the first thing you see.",
  },
  deep_work: {
    name: "Deep work",
    headline: "Make today count.",
    subhead:
      "Focus blocks, top priorities, and a suggested next step to keep you in flow.",
  },
  study: {
    name: "Study",
    headline: "Move the work forward.",
    subhead:
      "Goals, upcoming events, journal prompts, and the small wins already on the board.",
  },
  business: {
    name: "Business",
    headline: "What's building this week?",
    subhead:
      "Active areas, top goals, and the projects shaping the month ahead.",
  },
  creative: {
    name: "Creative",
    headline: "Make space for the work.",
    subhead:
      "A focused surface — journal, suggested next step, and the small metrics that matter.",
  },
  personal_growth: {
    name: "Personal growth",
    headline: "Reflect, plan, move forward.",
    subhead:
      "Goals, journal, important memories, and suggestions from your recorded activity.",
  },
  custom: {
    name: "Workspace",
    headline: "Your space — built from your prompt.",
    subhead: "Drag, resize, and tune until it fits the way you think.",
  },
};

export function buildWorkspaceDraft(
  prompt: string,
  context: PromptContext = {},
): WorkspaceDraft {
  const preset = classifyPrompt(prompt);
  const copy = PRESET_COPY[preset];
  const name = (context.name?.trim() || copy.name).slice(0, 60);
  const widgets = registryWidgetsFor(preset);

  return {
    preset,
    name,
    headline: copy.headline,
    subhead: copy.subhead,
    widgets,
  };
}

/* ---------------------------------------------------------------- *\
 * Registry-backed widget assembly
\* ---------------------------------------------------------------- */

export const DEFAULT_MAX_WORKSPACE_WIDGETS = 12;

export function registryWidgetsFor(
  preset: WorkspacePreset,
  limit: number = DEFAULT_MAX_WORKSPACE_WIDGETS,
): WidgetInstance[] {
  const registration: WidgetDefinition[] = go();
  return registration.filter((def) => def.defaultFor.includes(preset))
    .slice(0, limit)
    .map((def, index) => ({
      id: `w-${def.kind}-${index}-${preset}`,
      kind: def.kind,
      size: def.defaultSize,
      priority: def.defaultPriority,
      position: def.defaultPosition,
      hidden: false,
    }));

  // Hoisted to a separate function so the tree-shaker sees only
  // the registry as a dependency — keeps the public API narrow.
  function go(): WidgetDefinition[] {
    const out: WidgetDefinition[] = [];
    for (const kind of [
      "today_focus",
      "ai_insight",
      "smart_metrics",
      "active_areas",
      "recent_activity",
      "journal_recent",
      "calendar_upcoming",
      "goals_progress",
      "memory_important",
      "quick_actions",
    ] as const) {
      const def = getWidgetDefinition(kind);
      if (def) out.push(def);
    }
    return out;
  }
}

/**
 * User-built custom override — used by the editor when the user
 * wants to skip the classifier and assemble a workspace directly.
 */
export function buildCustomWorkspaceDraft(
  name: string,
  kinds: readonly string[],
  context: PromptContext = {},
): WorkspaceDraft {
  const copy = PRESET_COPY.custom;
  const trimmedName = (name || copy.name).trim().slice(0, 60) || copy.name;
  const widgets: WidgetInstance[] = [];
  let i = 0;
  for (const kind of kinds) {
    const def = getWidgetDefinition(kind as WidgetKind);
    if (!def) continue;
    if (widgets.length >= DEFAULT_MAX_WORKSPACE_WIDGETS) break;
    widgets.push({
      id: `w-custom-${def.kind}-${i++}`,
      kind: def.kind,
      size: def.defaultSize,
      priority: def.defaultPriority,
      position: def.defaultPosition,
      hidden: false,
    });
  }

  return {
    preset: "custom",
    name: trimmedName,
    headline: copy.headline,
    subhead: copy.subhead,
    widgets,
  };
}

/* ---------------------------------------------------------------- *\
 * Smart adaptation engine — Phase 1 (pure recommendations)
 *
 * Given an interaction history (widget ids the user has engaged
 * with over the last N days), suggest hiding widgets that are
 * invisible from the active set. Pure — the dashboard surfaces the
 * list, the user approves, the reducer applies the change.
\* ---------------------------------------------------------------- */

export interface AdaptationInput {
  /** Most recently interacted widget ids, in reverse-chronological order. */
  recentInteractions: readonly string[];
  /** Workspace widgets in current order. */
  widgets: readonly WidgetInstance[];
  /** Number of days since the last interaction that still counts. */
  windowDays: number;
}

export interface AdaptationRecommendation {
  widgetId: string;
  reason: "stale" | "duplicated_source";
}

export function deriveAdaptations(
  input: AdaptationInput,
): readonly AdaptationRecommendation[] {
  const recent = new Set(input.recentInteractions);
  const out: AdaptationRecommendation[] = [];
  for (const widget of input.widgets) {
    if (widget.hidden) continue;
    if (!recent.has(widget.id)) {
      out.push({ widgetId: widget.id, reason: "stale" });
    }
  }
  return out;
}
