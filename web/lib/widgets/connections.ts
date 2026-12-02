/**
 * Orovi — Widget connections.
 *
 * The widget framework models cross-widget references as a graph
 * keyed by `WidgetKind`. Each widget declares which data sources
 * it reads from ("reads") and which widgets it influences
 * ("notifies"). The graph is pure — renderers consult it to call
 * out relationships in the UI (smart suggestions, "what depends
 * on this" tooltip).
 *
 * The graph is intentionally flat: nothing here produces code.
 * It's documentation that compiles, and consumers can make trust
 * statements about cross-pillar wiring without re-reading the
 * concrete renderers.
 */

import type { WidgetKind } from "./types";

export type DataSource =
  | "tasks"
  | "journal"
  | "goals"
  | "calendar"
  | "knowledge"
  | "memory"
  | "focus"
  | "projects"
  | "analytics"
  | "ai";

export interface WidgetConnection {
  kind: WidgetKind;
  reads: readonly DataSource[];
  notifies: readonly WidgetKind[];
  /** Single sentence surfaced in the smart-suggestion banner. */
  prose: string;
}

export const WIDGET_CONNECTIONS: readonly WidgetConnection[] = [
  {
    kind: "today_focus",
    reads: ["tasks", "calendar", "goals"],
    notifies: ["ai_insight", "calendar_upcoming", "goals_progress"],
    prose:
      "Reads today's top tasks; nudges calendar and goal widgets when priorities shift.",
  },
  {
    kind: "ai_insight",
    reads: ["ai", "journal", "memory"],
    notifies: ["memory_important", "recent_activity"],
    prose:
      "Surfaces quiet AI observations on top of journal and memory feeds.",
  },
  {
    kind: "smart_metrics",
    reads: ["tasks", "journal", "focus", "analytics"],
    notifies: ["recent_activity"],
    prose:
      "Five top-line metrics derived from today's tasks, journal, focus and analytics.",
  },
  {
    kind: "active_areas",
    reads: ["projects", "tasks", "calendar"],
    notifies: ["goals_progress"],
    prose:
      "Distribution of effort across projects and active areas; surfaces goal alignment.",
  },
  {
    kind: "recent_activity",
    reads: ["journal", "tasks", "knowledge", "calendar"],
    notifies: [],
    prose:
      "A quiet timeline of what happened across journal, tasks, knowledge, and calendar.",
  },
  {
    kind: "journal_recent",
    reads: ["journal", "memory"],
    notifies: ["ai_insight", "recent_activity"],
    prose:
      "Recent journal entries with memory-aware prompts; seeds AI insight and timeline.",
  },
  {
    kind: "calendar_upcoming",
    reads: ["calendar", "tasks", "focus"],
    notifies: ["today_focus"],
    prose:
      "Today's schedule and bound focus blocks; pushes deadlines into today's focus.",
  },
  {
    kind: "goals_progress",
    reads: ["goals", "projects", "tasks"],
    notifies: ["today_focus", "active_areas"],
    prose:
      "Top goals and milestones; reshapes today's focus when milestones advance.",
  },
  {
    kind: "memory_important",
    reads: ["memory", "journal"],
    notifies: ["ai_insight"],
    prose:
      "Important memories the user has chosen to keep; surfaces context for AI insight.",
  },
  {
    kind: "quick_actions",
    reads: ["tasks", "journal", "ai", "focus"],
    notifies: [],
    prose:
      "Five one-tap capture buttons spanning the four most common flows plus Ask AI.",
  },
];

export function getConnection(kind: WidgetKind): WidgetConnection | undefined {
  return WIDGET_CONNECTIONS.find((c) => c.kind === kind);
}

/** Convenience: list of widgets the renderer can preview on the
 *  "Smart additions" banner when a data source goes non-empty. */
export function widgetsForSource(
  source: DataSource,
): readonly WidgetKind[] {
  return WIDGET_CONNECTIONS.filter((c) => c.reads.includes(source)).map(
    (c) => c.kind,
  );
}
