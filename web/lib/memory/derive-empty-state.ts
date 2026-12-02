import type { Memory, MemoryEmptyState, MemorySuggestion } from "./types";

/**
 * Orovi — memory empty-state composer.
 *
 * Pure, deterministic. Picks one of four forward-moving variants
 * based on the active bank + pending queue. The dashboard renders
 * the same surface — the variants change shape only.
 *
 * Calibration anchors (matched by tests):
 *   blank             — 0 active memories AND 0 pending suggestions.
 *   just_meeting      — 0 active memories BUT pending suggestions exist.
 *   ready_to_suggest  — 1-3 memories, no pending suggestions.
 *   rich_bank         — ≥4 memories OR ≥1 pending suggestion.
 */

export function deriveMemoryEmptyState(input: {
  memories: Memory[];
  suggestions: MemorySuggestion[];
}): MemoryEmptyState {
  const activeMemories = input.memories.filter((m) => !m.archived);
  const pending = input.suggestions.filter((s) => s.status === "pending");

  if (activeMemories.length === 0 && pending.length === 0) {
    return {
      kind: "blank",
      eyebrow: "Day one",
      headline: "Orovi is just getting to know you.",
      body: "Your experiences will become your intelligence layer over time. There is nothing to do here yet.",
      cta_label: "Introduce yourself",
      cta_href: "/memory/personality",
    };
  }

  if (activeMemories.length === 0) {
    return {
      kind: "just_meeting",
      eyebrow: "Three candidates",
      headline: "Orovi noticed patterns and wants your permission to remember them.",
      body: "Review the three suggested memories and approve the ones that feel right. Nothing is saved without your approval.",
      cta_label: "Review suggestions",
      cta_href: "/memory/suggestions",
    };
  }

  if (activeMemories.length <= 3 && pending.length === 0) {
    return {
      kind: "ready_to_suggest",
      eyebrow: "Ready",
      headline: "Orovi is settling in.",
      body: `You have ${activeMemories.length} memories so far. As your journal, tasks, and conversations grow, suggestions will surface candidates worth keeping.`,
      cta_label: "See what Orovi knows",
      cta_href: "/memory",
    };
  }

  return {
    kind: "rich_bank",
    eyebrow: "Rich",
    headline: "Your intelligence layer is rich.",
    body: `${activeMemories.length} memories and ${pending.length} pending suggestions. Adjust personality, search, or open the controls — Orovi is ready.`,
    cta_label: "Open memory controls",
    cta_href: "/memory/controls",
  };
}

export const __testables = {
  deriveMemoryEmptyState,
};
