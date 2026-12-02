/**
 * Orovi — Widget registry.
 *
 * The single source of truth mapping every first-party
 * `WidgetKind` to its visible label, icon name, supported sizes,
 * default position, and which workspace presets include it as a
 * starter widget. Adding a new widget is one registry entry + one
 * concrete renderer component; the framework discovers both
 * through this table.
 *
 * Icon names are Lucide identifiers — resolved in the components
 * layer. The renderer consults `kind` and `size` only; everything
 * else is metadata.
 */

import type { GridPosition, WidgetKind, WidgetSize, WorkspacePreset } from "./types";

export interface WidgetDefinition {
  kind: WidgetKind;
  /** One-line label — shown in the "Add widget" menu and tile header. */
  label: string;
  /** Two-sentence promise — the value the widget delivers. */
  description: string;
  /** Lucide icon name. */
  icon: string;
  /** Sizes the widget supports — chosen openly; renderer picks first. */
  supportedSizes: readonly WidgetSize[];
  /** Default size when the widget is added (AI suggestions may override). */
  defaultSize: WidgetSize;
  /** Default priority ordering. */
  defaultPriority: "low" | "normal" | "high" | "spotlight";
  /** Default grid position in a 12-column desktop layout. */
  defaultPosition: GridPosition;
  /** Which workspace presets include this widget by default. */
  defaultFor: readonly WorkspacePreset[];
  /** Lowercased keyword tokens for in-menu search. */
  keywords: readonly string[];
}

export const WIDGET_REGISTRY: readonly WidgetDefinition[] = [
  {
    kind: "today_focus",
    label: "Today's focus",
    description:
      "The three priorities you should look at first — sorted by urgency and deadline.",
    icon: "Target",
    supportedSizes: ["standard", "hero", "wide"],
    defaultSize: "hero",
    defaultPriority: "high",
    defaultPosition: { col: 0, width: 8, height: 2 },
    defaultFor: ["morning", "deep_work", "study", "business", "personal_growth"],
    keywords: [
      "today",
      "focus",
      "priority",
      "priorities",
      "urgent",
      "top",
      "first",
      "deadline",
      "tasks",
    ],
  },
  {
    kind: "ai_insight",
    label: "Suggested next step",
    description:
      "Suggestions based on your recorded tasks and reflections.",
    icon: "Sparkles",
    supportedSizes: ["compact", "standard", "hero"],
    defaultSize: "standard",
    defaultPriority: "high",
    defaultPosition: { col: 8, width: 4, height: 2 },
    defaultFor: ["morning", "deep_work", "personal_growth", "creative"],
    keywords: [
      "ai",
      "insight",
      "observe",
      "observation",
      "reflection",
      "pattern",
      "calm",
    ],
  },
  {
    kind: "smart_metrics",
    label: "Smart metrics",
    description:
      "Five numbers that summarise where you are — tasks done, words written, focus hours.",
    icon: "BarChart3",
    supportedSizes: ["standard", "wide", "hero"],
    defaultSize: "wide",
    defaultPriority: "normal",
    defaultPosition: { col: 0, width: 12, height: 1 },
    defaultFor: [
      "morning",
      "deep_work",
      "study",
      "business",
      "personal_growth",
      "creative",
    ],
    keywords: ["metrics", "stats", "numbers", "summary", "growth", "overview"],
  },
  {
    kind: "active_areas",
    label: "Active areas",
    description:
      "What you are spending effort on — grouped by project, role, or topic.",
    icon: "Layers",
    supportedSizes: ["compact", "standard"],
    defaultSize: "standard",
    defaultPriority: "normal",
    defaultPosition: { col: 0, width: 6, height: 2 },
    defaultFor: ["business", "study", "creative"],
    keywords: ["areas", "projects", "effort", "distribution", "balance"],
  },
  {
    kind: "recent_activity",
    label: "Recent activity",
    description:
      "A quiet timeline of what happened — tasks completed, journal entries, learning.",
    icon: "Activity",
    supportedSizes: ["compact", "standard", "wide"],
    defaultSize: "wide",
    defaultPriority: "normal",
    defaultPosition: { col: 0, width: 12, height: 2 },
    defaultFor: ["morning", "personal_growth"],
    keywords: ["recent", "timeline", "history", "activity", "log"],
  },
  {
    kind: "journal_recent",
    label: "Journal entries",
    description:
      "Your most recent reflections — quick to revisit, gentle on the eye.",
    icon: "NotebookPen",
    supportedSizes: ["compact", "standard", "wide"],
    defaultSize: "standard",
    defaultPriority: "normal",
    defaultPosition: { col: 0, width: 6, height: 2 },
    defaultFor: ["morning", "personal_growth", "creative"],
    keywords: [
      "journal",
      "reflection",
      "writing",
      "entry",
      "recent",
      "diary",
      "thoughts",
    ],
  },
  {
    kind: "calendar_upcoming",
    label: "Upcoming events",
    description:
      "The next slice of your day — events, focus blocks, and free time.",
    icon: "CalendarClock",
    supportedSizes: ["compact", "standard"],
    defaultSize: "standard",
    defaultPriority: "high",
    defaultPosition: { col: 6, width: 6, height: 2 },
    defaultFor: ["morning", "deep_work", "business", "study"],
    keywords: [
      "calendar",
      "schedule",
      "events",
      "today",
      "upcoming",
      "next",
      "focus-block",
    ],
  },
  {
    kind: "goals_progress",
    label: "Goals progress",
    description:
      "Your top goals and milestones — small wins made visible.",
    icon: "Goal",
    supportedSizes: ["compact", "standard", "wide"],
    defaultSize: "standard",
    defaultPriority: "normal",
    defaultPosition: { col: 0, width: 6, height: 2 },
    defaultFor: ["business", "study", "personal_growth", "creative"],
    keywords: ["goals", "progress", "milestones", "achievements", "wins"],
  },
  {
    kind: "memory_important",
    label: "Important memories",
    description:
      "What Orovi remembers about you — controllable, never automatic.",
    icon: "Brain",
    supportedSizes: ["compact", "standard"],
    defaultSize: "compact",
    defaultPriority: "low",
    defaultPosition: { col: 6, width: 6, height: 1 },
    defaultFor: ["personal_growth", "deep_work"],
    keywords: ["memory", "remember", "context", "facts", "history"],
  },
  {
    kind: "quick_actions",
    label: "Quick actions",
    description:
      "Five one-tap buttons — capture a thought, a priority, or a conversation.",
    icon: "Zap",
    supportedSizes: ["standard", "wide", "hero"],
    defaultSize: "wide",
    defaultPriority: "normal",
    defaultPosition: { col: 0, width: 12, height: 1 },
    defaultFor: ["morning", "deep_work", "creative", "study", "business"],
    keywords: [
      "actions",
      "capture",
      "quick",
      "fast",
      "buttons",
      "shortcuts",
      "one-tap",
    ],
  },
  {
    kind: "briefing_card",
    label: "Morning briefing",
    description:
      "Real calendar + tasks + health brief — focus on consolidation, not expansion.",
    icon: "Sunrise",
    supportedSizes: ["standard", "wide", "hero"],
    defaultSize: "hero",
    defaultPriority: "spotlight",
    defaultPosition: { col: 0, width: 12, height: 2 },
    defaultFor: ["morning", "deep_work", "personal_growth"],
    keywords: [
      "briefing",
      "morning",
      "focus",
      "calendar",
      "tasks",
      "health",
      "consolidate",
      "overview",
    ],
  },
];

export function getWidgetDefinition(
  kind: WidgetKind,
): WidgetDefinition | undefined {
  return WIDGET_REGISTRY.find((def) => def.kind === kind);
}

export function registeredKinds(): readonly WidgetKind[] {
  return WIDGET_REGISTRY.map((def) => def.kind);
}
