"use client";

import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
import { Card, CardContent } from "@/components/ui/card";
import { useFocusSessions } from "@/hooks/use-focus";
import { useStatisticsOverview } from "@/hooks/use-statistics";

/**
 * `/analytics/report` — honest report surface.
 *
 * Long-form report generation (prose summaries, trend narratives)
 * needs an analytics backend that does not exist yet, so this page
 * shows the caller's real current numbers rather than a fabricated
 * weekly report. The previous implementation rendered a sample
 * report card with invented prose and score ribbons.
 */
export default function AnalyticsReportPage() {
  const stats = useStatisticsOverview("month");
  const focus = useFocusSessions();

  if (stats.isLoading || focus.isLoading) {
    return <LoadingState label="Loading your report" />;
  }

  if (stats.isError || focus.isError) {
    return (
      <ErrorState
        title="Couldn't load your report"
        description="Aroha couldn't reach the hub. Check your connection and try again."
        onRetry={() => {
          void stats.refetch();
          void focus.refetch();
        }}
      />
    );
  }

  const overview = stats.data;
  const focusMinutes = (focus.data ?? []).reduce(
    (sum, session) => sum + session.actual_duration_minutes,
    0,
  );

  return (
    <div className="grid gap-8">
      <header>
        <h2 className="text-2xl font-semibold tracking-tight">Monthly report</h2>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
          This month at a glance, straight from your data. Narrative
          report generation lands when the analytics backend ships;
          until then no prose here is invented.
        </p>
      </header>

      <Card>
        <CardContent className="grid gap-6 pt-6 sm:grid-cols-2 lg:grid-cols-3">
          <Row label="Tasks" value={`${overview?.tasks.completed ?? 0} of ${overview?.tasks.total ?? 0} completed`} />
          <Row label="Journal" value={`${overview?.journal.entries_count ?? 0} entries · ${overview?.journal.current_streak ?? 0}-day streak`} />
          <Row label="Reading" value={`${overview?.reading.books_finished ?? 0} books · ${overview?.reading.pages_read ?? 0} pages`} />
          <Row label="AI chats" value={`${overview?.ai.total_conversations ?? 0} conversations`} />
          <Row label="Focus" value={`${focusMinutes} minutes across ${focus.data?.length ?? 0} sessions`} />
          <Row label="Productivity score" value={`${overview?.productivity.score ?? 0} / 100`} />
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 text-base font-medium text-foreground">{value}</dd>
    </div>
  );
}
