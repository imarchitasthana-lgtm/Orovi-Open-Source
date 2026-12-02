"use client";

import type { ReactNode } from "react";

import Link from "next/link";
import {
  BarChart3,
  BookMarked,
  Brain,
  CheckCircle2,
  Clock,
  PenLine,
  Timer,
} from "lucide-react";

import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useFocusSessions } from "@/hooks/use-focus";
import { useStatisticsOverview } from "@/hooks/use-statistics";

/**
 * `/analytics` — real-data analytics overview.
 *
 * Every number on this page is computed from the caller's own data:
 * task completion, journal entries/streak, reading progress, AI
 * conversations (all hub-backed) plus focus minutes from the caller's
 * stored focus sessions. The previous implementation rendered pinned
 * sample bundles (invented personal scores, momentum sparks, capture
 * percentages) so the demo always looked populated.
 */
export default function AnalyticsPage() {
  const stats = useStatisticsOverview("month");
  const focus = useFocusSessions();

  if (stats.isLoading || focus.isLoading) {
    return <LoadingState label="Loading analytics" />;
  }

  if (stats.isError || focus.isError) {
    return (
      <ErrorState
        title="Couldn't load analytics"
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
  const isEmpty =
    !overview ||
    (overview.tasks.total === 0 &&
      overview.journal.entries_count === 0 &&
      overview.reading.books_total === 0 &&
      overview.ai.total_conversations === 0 &&
      focusMinutes === 0);

  if (isEmpty) {
    return (
      <div className="grid gap-6">
        <header>
          <h2 className="text-2xl font-semibold tracking-tight">Analytics</h2>
        </header>
        <Card className="p-10 text-center">
          <p className="text-base font-medium text-foreground">
            Your analytics will appear here as you use Aroha
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Analytics are computed from your own tasks, journal, reading,
            conversations, and focus sessions — nothing is estimated or
            pre-filled.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="grid gap-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Analytics</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Real numbers from your data — computed on your hub, nothing estimated.
          </p>
        </div>
        <Link
          href="/statistics"
          className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-muted-foreground transition hover:text-foreground"
        >
          <BarChart3 className="h-4 w-4" aria-hidden="true" />
          Open Insights
        </Link>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<CheckCircle2 className="h-5 w-5" aria-hidden="true" />}
          label="Tasks"
          value={`${overview.tasks.completed} completed`}
          detail={`${overview.tasks.total} total · ${overview.tasks.completion_rate}% completion`}
        />
        <StatCard
          icon={<PenLine className="h-5 w-5" aria-hidden="true" />}
          label="Journal"
          value={`${overview.journal.entries_count} entries`}
          detail={`${overview.journal.current_streak}-day streak · ${overview.journal.total_words} words`}
        />
        <StatCard
          icon={<BookMarked className="h-5 w-5" aria-hidden="true" />}
          label="Reading"
          value={`${overview.reading.books_finished} finished`}
          detail={`${overview.reading.pages_read} pages · ${overview.reading.books_in_progress} in progress`}
        />
        <StatCard
          icon={<Brain className="h-5 w-5" aria-hidden="true" />}
          label="AI companion"
          value={`${overview.ai.total_conversations} chats`}
          detail="Stored locally on your hub"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<Timer className="h-5 w-5" aria-hidden="true" />}
          label="Focus time"
          value={`${focusMinutes} min`}
          detail="Across your completed focus sessions"
          subtle
        />
        <StatCard
          icon={<Clock className="h-5 w-5" aria-hidden="true" />}
          label="Productivity score"
          value={overview ? `${overview.productivity.score} / 100` : "—"}
          detail={overview ? overview.productivity.summary : ""}
          subtle
        />
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        Weekly and yearly report generation will appear here once the
        analytics backend is wired. Until then, everything on this page is
        computed live from the data you&apos;ve actually created.
      </p>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  detail,
  subtle = false,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  detail: string;
  subtle?: boolean;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-3 space-y-0">
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-md ${
            subtle ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary"
          }`}
        >
          {icon}
        </div>
        <CardTitle className="text-sm font-medium">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-semibold tabular-nums leading-none">{value}</p>
        <p className="mt-1.5 text-xs text-muted-foreground">{detail}</p>
      </CardContent>
    </Card>
  );
}
