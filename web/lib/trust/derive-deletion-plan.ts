/**
 * Orovi — Trust Center deletion-plan deriver.
 *
 * Pure. Builds a `DeletionPlan` per DeletionKind with explicit
 * consequences, cooldown, double-confirmation requirement, and
 * undo window. The full-account plan is the most conservative —
 * 24h cooldown, double confirmation phrase.
 */

import {
  DELETION_CONFIRMATION_PHRASE,
  DELETION_COOLDOWN_HOURS,
  DELETION_UNDO_WINDOW_HOURS,
} from "./constants";

import type {
  DeletionConsequence,
  DeletionKind,
  DeletionPlan,
  DeletionRing,
} from "./types";

const CONSEQUENCES: Record<DeletionKind, DeletionConsequence[]> = {
  single_item: [
    {
      effect: "Removes one item Orovi would otherwise surface.",
      ring: "write_safe",
      reversible: true,
    },
  ],
  category_wipe: [
    {
      effect: "Clears every record in the chosen category for this account.",
      ring: "write_safe",
      reversible: true,
    },
    {
      effect: "Orovi will stop learning from this category until new records arrive.",
      ring: "read_only",
      reversible: false,
    },
  ],
  ai_memory_clear: [
    {
      effect: "Orovi forgets everything it remembered about you.",
      ring: "write_safe",
      reversible: true,
    },
    {
      effect: "Future interactions will not benefit from prior context for 30 days.",
      ring: "read_only",
      reversible: false,
    },
  ],
  full_account: [
    {
      effect: "Deletes tasks, goals, journal, knowledge, projects, files, AI memories, and conversations.",
      ring: "destructive",
      reversible: false,
    },
    {
      effect: "Disconnects every connected app.",
      ring: "destructive",
      reversible: false,
    },
    {
      effect: "Revokes every session on every device within 15 minutes.",
      ring: "destructive",
      reversible: false,
    },
  ],
};

const DESCRIPTORS: Record<
  DeletionKind,
  { target: string; headline: string; body: string; double: boolean }
> = {
  single_item: {
    target: "This single item",
    headline: "Delete this item?",
    body: "Orovi will remove it from your records. You have 24 hours to undo.",
    double: false,
  },
  category_wipe: {
    target: "One category",
    headline: "Clear this category?",
    body: "Orovi will remove every record in this category. Sync will reset for that pillar.",
    double: false,
  },
  ai_memory_clear: {
    target: "All AI memory",
    headline: "Forget everything Orovi learned?",
    body: "Orovi will clear its memory and start fresh. You will be asked to confirm.",
    double: true,
  },
  full_account: {
    target: "Your entire account",
    headline: "Delete account forever?",
    body: "This cannot be undone after 24 hours. Orovi will start a 24-hour cool-down timer; you can cancel at any moment before it elapses.",
    double: true,
  },
};

export function deriveDeletionPlan(kind: DeletionKind): DeletionPlan {
  const desc = DESCRIPTORS[kind];
  return {
    kind,
    target_label: desc.target,
    consequences: CONSEQUENCES[kind],
    cooldown_hours: kind === "full_account" ? DELETION_COOLDOWN_HOURS : 0,
    confirmation_phrase: DELETION_CONFIRMATION_PHRASE,
    undo_window_hours: DELETION_UNDO_WINDOW_HOURS,
    requires_double_confirmation: desc.double,
    headline: desc.headline,
    body: desc.body,
  };
}

export function ringForDeletion(
  kind: DeletionKind,
): DeletionRing {
  if (kind === "full_account") return "destructive";
  if (kind === "ai_memory_clear") return "write_safe";
  return "write_safe";
}

export const __testables = {
  deriveDeletionPlan,
  ringForDeletion,
  CONSEQUENCES,
  DESCRIPTORS,
  DELETION_CONFIRMATION_PHRASE,
  DELETION_COOLDOWN_HOURS,
  DELETION_UNDO_WINDOW_HOURS,
};
