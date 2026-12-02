"use client";

import { useMemo } from "react";

import {
  VOICE_ACTIONS,
  getVoiceAction,
} from "@/lib/voice/actions";
import type { VoiceActionDescriptor, VoiceActionId } from "@/lib/voice/types";

/**
 * `<useVoiceActions>` — typed lookup surface over the voice action
 * registry. Used by the action-list component, the privacy card,
 * and any UI that wants to render the canonical descriptor for an
 * action without re-deriving icon / label / confirmation level.
 */

export interface UseVoiceActionsReturn {
  /** Map every action by id — keyed for O(1) lookup. */
  resolve: (id: VoiceActionId) => VoiceActionDescriptor;
  /** Ordered list of every action — used by the action-list grid. */
  list: readonly VoiceActionDescriptor[];
  /** Filter to a subset (e.g. intents surfaced by a particular surface). */
  filter: (predicate: (a: VoiceActionDescriptor) => boolean) => readonly VoiceActionDescriptor[];
}

export function useVoiceActions(): UseVoiceActionsReturn {
  return useMemo<UseVoiceActionsReturn>(
    () => ({
      resolve: getVoiceAction,
      list: VOICE_ACTIONS,
      filter: (predicate) => VOICE_ACTIONS.filter(predicate),
    }),
    [],
  );
}
