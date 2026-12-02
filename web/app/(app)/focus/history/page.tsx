"use client";

import {
  BestTimeChart,
  FocusEmptyState,
  FocusInsightsStrip,
  RecentSessionsList,
} from "@/components/focus";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
import { useFocusSessions } from "@/hooks/use-focus";
import { deriveFocusInsights } from "@/lib/focus";
import type { FocusSessionInputs } from "@/lib/focus/types";

/**
 * History + stats route.
 *
 * Charts and lists come from the caller's completed sessions stored on
 * the hub. The previous implementation rendered sample sessions so the
 * recording script never saw an empty screen.
 */
export default function FocusHistoryPage() {
  const sessions = useFocusSessions();

  if (sessions.isLoading) {
    return <LoadingState label="Loading session history" />;
  }

  if (sessions.isError) {
    return (
      <ErrorState
        title="Couldn't load history"
        description="Aroha couldn't reach the hub. Check your connection and try again."
        onRetry={() => void sessions.refetch()}
      />
    );
  }

  const recentSessions = sessions.data ?? [];

  if (recentSessions.length === 0) {
    return (
      <div className="grid gap-6">
        <header>
          <h2 className="text-2xl font-semibold tracking-tight">History &amp; stats</h2>
        </header>
        <FocusEmptyState variant="no_history" />
      </div>
    );
  }

  const inputs: FocusSessionInputs = {
    activeTasks: [],
    calendarContext: [],
    recentScores: [],
    pinnedProject: null,
    recentSessions,
  };
  const insights = deriveFocusInsights(inputs, new Date());

  return (
    <div className="grid gap-10">
      <header>
        <h2 className="text-2xl font-semibold tracking-tight">History &amp; stats</h2>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
          Aroha logs sessions with no streak pressure. Density, peak, and
          rhythm are the three patterns - they're personal records, not
          scores to defend.
        </p>
      </header>
      <section className="grid gap-6 lg:grid-cols-2">
        <BestTimeChart sessions={recentSessions} />
        <FocusInsightsStrip insights={insights} />
      </section>
      <section>
        <h3 className="mb-4 text-base font-semibold">Recent sessions</h3>
        <RecentSessionsList sessions={recentSessions} />
      </section>
    </div>
  );
}
