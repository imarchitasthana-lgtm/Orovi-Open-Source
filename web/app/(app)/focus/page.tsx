"use client";

import {
  BestTimeChart,
  ConsistencyCard,
  FocusEmptyState,
  FocusHero,
  FocusInsightsStrip,
} from "@/components/focus";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
import { useFocusSessions } from "@/hooks/use-focus";
import { useTasks } from "@/hooks/use-tasks";
import {
  deriveFocusEmptyState,
  deriveFocusInsights,
  deriveFocusStreak,
  deriveRecommendationBundle,
} from "@/lib/focus";
import { taskListToTaskLites } from "@/lib/focus/task-adapter";
import type { FocusSessionInputs } from "@/lib/focus/types";

/**
 * Focus home route.
 *
 * Renders from the caller's real completed sessions and real tasks.
 * Until a user finishes a session the surface shows the honest empty
 * state — the previous implementation rendered sample sessions
 * pinned to a fixture clock so the recording script never saw a
 * loading or empty screen.
 */
export default function FocusHomePage() {
  const sessions = useFocusSessions();
  const tasks = useTasks();

  if (sessions.isLoading || tasks.isLoading) {
    return <LoadingState label="Loading your focus space" />;
  }

  if (sessions.isError || tasks.isError) {
    return (
      <ErrorState
        title="Couldn't load focus"
        description="Aroha couldn't reach the hub. Check your connection and try again."
        onRetry={() => {
          void sessions.refetch();
          void tasks.refetch();
        }}
      />
    );
  }

  const recentSessions = sessions.data ?? [];
  const activeTasks = taskListToTaskLites(tasks.data ?? []);

  const inputs: FocusSessionInputs = {
    activeTasks,
    calendarContext: [],
    recentScores: [],
    pinnedProject: null,
    recentSessions,
  };

  const empty = deriveFocusEmptyState(inputs, new Date());
  const isDashboard = empty.variant !== "blank" && empty.variant !== "no_history";

  if (!isDashboard) {
    return <FocusEmptyState variant={empty.variant} />;
  }

  const recommendation = deriveRecommendationBundle(inputs, new Date());
  const streak = deriveFocusStreak(inputs, new Date());
  const insights = deriveFocusInsights(inputs, new Date());

  return (
    <div className="grid gap-10">
      <FocusHero recommendation={recommendation} streak={streak} />
      <FocusInsightsStrip insights={insights} />
      {recentSessions.length > 0 ? (
        <section className="grid gap-6 lg:grid-cols-2">
          <BestTimeChart sessions={recentSessions} />
          <ConsistencyCard streak={streak} sessionCount={recentSessions.length} />
        </section>
      ) : null}
    </div>
  );
}
