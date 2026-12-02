"use client";

import { useMemo } from "react";

import { DailyBriefingCard } from "@/components/notifications";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoading } from "@/components/ui/loading-states";
import { ApiErrorState } from "@/components/ui/error-states";
import { PageHeader } from "@/components/ui/page-header";
import { Section } from "@/components/layout";
import { useTasks } from "@/hooks/use-tasks";
import { useStatisticsOverview } from "@/hooks/use-statistics";
import {
  DEFAULT_NOTIFICATION_PREFS,
  deriveDailyBriefing,
  type BriefingInputs,
  type DailyBriefing,
} from "@/lib/notifications";

/**
 * /inbox/briefing — the daily briefing, derived from real data.
 *
 * Every number comes from the caller's actual tasks and journal
 * (via the statistics overview, which aggregates the list
 * endpoints). Calendar inputs stay nulls — the calendar backend
 * does not feed the briefing yet — and the deriver's low-confidence
 * grading reflects that honestly instead of inventing events.
 */

function calendarInputs(): BriefingInputs["calendar"] {
  // No calendar-derived briefing yet: the hub has an events store
  // but no briefing composer. Neutral, honest inputs.
  return {
    next_event_title: null,
    next_event_in_min: null,
    free_blocks_today: 0,
    conflict_detected: false,
  };
}

export default function BriefingPage() {
  const { data: tasks, isLoading: tasksLoading, error: tasksError, refetch: refetchTasks } = useTasks();
  const { data: stats, isLoading: statsLoading, error: statsError, refetch: refetchStats } =
    useStatisticsOverview("today");

  const briefing = useMemo<DailyBriefing | null>(() => {
    if (!tasks || !stats) return null;
    const now = new Date();
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);

    const overdue = tasks.filter(
      (t) => t.status !== "completed" && t.deadline && new Date(t.deadline) < now,
    ).length;
    const todayTasks = tasks.filter((t) => {
      if (!t.deadline || t.status === "completed") return false;
      const d = new Date(t.deadline);
      return d >= todayStart && d < new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);
    }).length;

    const lastEntryOffsetDays = stats.journal.entries_count > 0 ? 0 : null;

    return deriveDailyBriefing(
      {
        calendar: calendarInputs(),
        priorities: {
          overdue_tasks: overdue,
          today_tasks: todayTasks,
          deep_work_block_min: null,
        },
        goal: {
          goal_id: null,
          goal_title: null,
          days_to_target: null,
          focus_recommendation: "",
        },
        journal: {
          last_entry_offset_days: lastEntryOffsetDays,
          suggested_now: lastEntryOffsetDays === null,
          suggested_prompt: null,
        },
      },
      DEFAULT_NOTIFICATION_PREFS,
      now,
    );
  }, [tasks, stats]);

  const isLoading = tasksLoading || statsLoading;
  const error = tasksError ?? statsError;
  const refetch = tasksError ? refetchTasks : refetchStats;

  if (isLoading) {
    return (
      <Section density="comfortable">
        <PageHeader title="Reality check" description="Composing a briefing from your real data…" />
        <PageLoading label="Gathering today's numbers…" />
      </Section>
    );
  }

  if (error) {
    return (
      <Section density="comfortable">
        <PageHeader title="Reality check" description="We couldn't compose your briefing." />
        <ApiErrorState error={error} onRetry={refetch} />
      </Section>
    );
  }

  if (!briefing) {
    return (
      <Section density="comfortable">
        <PageHeader
          title="Reality check"
          description="A morning summary built from your real tasks and journal."
        />
        <EmptyState
          title="Nothing to brief yet"
          description="Add a task with a deadline or write a journal entry, and tomorrow's briefing will have real numbers to work with."
        />
      </Section>
    );
  }

  return (
    <Section density="comfortable">
      <PageHeader
        title="Reality check"
        description="A short, honest read of what deserves your attention."
      />
      <DailyBriefingCard
        briefing={briefing}
        onRefresh={() => {
          void refetchTasks();
          void refetchStats();
        }}
      />
    </Section>
  );
}
