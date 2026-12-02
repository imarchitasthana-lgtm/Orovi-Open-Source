"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  createEmptyInteractionLog,
  INTERACTION_LOG_STORAGE_KEY,
  INTERACTION_LOG_RETENTION_DAYS,
  parseInteractionLog,
  pruneInteractionLog,
  recordInteraction,
  serializeInteractionLog,
  type AdaptationRecommendation,
  type InteractionEntry,
  type InteractionLog,
} from "@/lib/widgets/interaction-log";
import { deriveAdaptationsFromLog } from "@/lib/widgets/interaction-log";

/**
 * useInteractionLog — lightweight per-widget interaction store.
 *
 * Lives in its own localStorage key separate from `DashboardState`
 * so a single click doesn't trigger a full reducer cycle or
 * dashboard-localStorage write. The hook reads on mount, writes
 * through after each record, and exposes a recent-ids selector for
 * smart-adaptation banners.
 */
export function useInteractionLog(): UseInteractionLog {
  const [log, setLog] = useState<InteractionLog>(() => createEmptyInteractionLog());
  const hydratedRef = useRef(false);

  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(INTERACTION_LOG_STORAGE_KEY);
      setLog(parseInteractionLog(raw));
    } catch {
      /* corrupt JSON — start fresh. */
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!hydratedRef.current) return;
    try {
      window.localStorage.setItem(
        INTERACTION_LOG_STORAGE_KEY,
        serializeInteractionLog(pruneInteractionLog(log)),
      );
    } catch {
      /* quota or disabled storage — keep state in memory. */
    }
  }, [log]);

  const record = useCallback(
    (entry: InteractionEntry) => {
      setLog((prev) => recordInteraction(prev, entry));
    },
    [],
  );

  const recent = useMemo<readonly string[]>(
    () =>
      log.entries
        .slice(-128)
        .map((entry) => entry.widgetId)
        .reverse(),
    [log.entries],
  );

  const deriveAdaptations = useCallback(
    (widgets: import("@/lib/widgets/types").WidgetInstance[], windowDays: number): readonly AdaptationRecommendation[] =>
      deriveAdaptationsFromLog({
        recentInteractions: recent,
        widgets,
        windowDays,
      }),
    [recent],
  );

  const clearLog = useCallback(() => {
    setLog(createEmptyInteractionLog());
  }, []);

  return {
    record,
    recent,
    deriveAdaptations,
    clearLog,
    retentionDays: INTERACTION_LOG_RETENTION_DAYS,
  };
}

export interface UseInteractionLog {
  record: (entry: InteractionEntry) => void;
  recent: readonly string[];
  deriveAdaptations: (
    widgets: import("@/lib/widgets/types").WidgetInstance[],
    windowDays: number,
  ) => readonly AdaptationRecommendation[];
  clearLog: () => void;
  retentionDays: number;
}
