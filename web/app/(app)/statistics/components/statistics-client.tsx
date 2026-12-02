"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { HeroStat } from "@/components/ui/hero-stat";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyHero, EmptyIllustrations } from "@/components/ui/empty-hero";
import { PageLoading } from "@/components/ui/loading-states";
import { ApiErrorState } from "@/components/ui/error-states";
import { Container, Grid, Section, Stack } from "@/components/layout";
import { useStatisticsOverview, useStatisticsTrends, useStatisticsInsights } from "@/hooks/use-statistics";
import type { TimeRange } from "@/lib/api/statistics";

import { StatisticsTimeRange } from "./statistics-time-range";
import { TaskStatusChart } from "./task-status-chart";
import { ActivityBarChart } from "./activity-bar-chart";
import { ReadingProgressChart } from "./reading-progress-chart";
import { InsightCard } from "./insight-card";
import { StatisticsReports } from "./statistics-reports";
import { ChartCard } from "./chart-card";

/**
 * Statistics & Insights workspace (client).
 *
 * Every number on this page is computed from the caller's real list
 * endpoints. The hero shows the current heuristic score and a plain
 * summary; no synthetic sparkline and no "vs previous" delta are
 * drawn because the hub does not record history yet.
 */
export function StatisticsClient() {
  const [range, setRange] = useState<TimeRange>("month");
  const { data, isLoading, error, refetch } = useStatisticsOverview(range);
  const { data: trends, isLoading: trendsLoading } = useStatisticsTrends(range);
  const { data: insights, isLoading: insightsLoading } = useStatisticsInsights(range);

  const chartData = useMemo(() => {
    if (!data) return [];
    return [
      { name: "Completed", value: data.tasks.completed, fill: "hsl(var(--success))" },
      { name: "Pending", value: data.tasks.pending, fill: "hsl(var(--warning))" },
      { name: "In Progress", value: data.tasks.in_progress, fill: "hsl(var(--primary))" },
    ];
  }, [data]);

  const activityData = useMemo(() => {
    if (!data) return [];
    return [
      { name: "Tasks", value: data.tasks.completed },
      { name: "Journal", value: data.journal.entries_count },
      { name: "Reading", value: data.reading.pages_read },
      { name: "AI", value: data.ai.total_conversations },
    ];
  }, [data]);

  const readingData = useMemo(() => {
    if (!data) return [];
    return [
      { name: "Finished", value: data.reading.books_finished, fill: "hsl(var(--success))" },
      { name: "In Progress", value: data.reading.books_in_progress, fill: "hsl(var(--primary))" },
      {
        name: "Want to Read",
        value: Math.max(
          0,
          data.reading.books_total - data.reading.books_finished - data.reading.books_in_progress,
        ),
        fill: "hsl(var(--muted-foreground))",
      },
    ];
  }, [data]);

  if (isLoading) {
    return (
      <Container>
        <Section density="comfortable">
          <PageHeader title="Statistics" description="Loading your insights…" />
          <PageLoading label="Crunching your numbers…" />
        </Section>
      </Container>
    );
  }

  if (error) {
    return (
      <Container>
        <Section density="comfortable">
          <PageHeader title="Statistics" description="We couldn't load your insights." />
          <ApiErrorState error={error} onRetry={refetch} />
        </Section>
      </Container>
    );
  }

  if (!data) {
    return (
      <Container>
        <Section density="comfortable">
          <PageHeader title="Statistics" description="No data available yet." />
          <EmptyHero
            eyebrow="Quiet so far"
            title="No insights yet"
            description="Complete a task, write a journal entry, or add a book to see your statistics."
            illustration={<EmptyIllustrations.RisingBars />}
          />
        </Section>
      </Container>
    );
  }

  const hasAnyActivity =
    data.tasks.total > 0 ||
    data.journal.entries_count > 0 ||
    data.reading.books_total > 0 ||
    data.ai.total_conversations > 0;

  if (!hasAnyActivity) {
    return (
      <Container>
        <Section density="comfortable">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <PageHeader
              title="Statistics & Insights"
              description="Understand your life at a glance. Every metric is designed to help you make better decisions."
            />
            <StatisticsTimeRange value={range} onChange={setRange} />
          </div>
          <EmptyHero
            eyebrow="Quiet so far"
            title="No activity yet"
            description="Complete a task, write a journal entry, add a book, or start a chat to see your first insights."
            illustration={<EmptyIllustrations.RisingBars />}
          />
        </Section>
      </Container>
    );
  }

  return (
    <Container>
      <Section density="comfortable">
        <Stack gap="lg">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <PageHeader
              title="Statistics & Insights"
              description="Understand your life at a glance. Every metric is designed to help you make better decisions."
            />
            <StatisticsTimeRange value={range} onChange={setRange} />
          </div>

          {/* Hero anchor — the current heuristic score with a plain
              summary. No sparkline or % delta: those would be synthetic
              until the trends API records real history. */}
          <HeroStat
            label="Productivity score"
            value={data.productivity.score}
            caption={data.productivity.summary}
          />

          <Grid cols={[1, 2, 4]} gap="md">
            <StatCard
              label="Task Completion"
              value={`${data.tasks.completion_rate}%`}
              footer={`${data.tasks.completed} of ${data.tasks.total} tasks completed`}
            />
            <StatCard
              label="Journal Streak"
              value={data.journal.current_streak}
              badge={data.journal.current_streak > 0 ? "Active" : undefined}
              footer={`${data.journal.entries_count} entries · ${data.journal.total_words.toLocaleString()} words`}
            />
            <StatCard
              label="Pages Read"
              value={data.reading.pages_read.toLocaleString()}
              badge={`${data.reading.books_finished} finished`}
              footer={`${data.reading.books_in_progress} books in progress`}
            />
            <StatCard
              label="AI Conversations"
              value={data.ai.total_conversations}
              footer="Conversations with Aroha"
            />
          </Grid>

          <Grid cols={[1, 1, 2]} gap="lg">
            <ChartCard title="Task Status">
              <TaskStatusChart data={chartData} />
            </ChartCard>

            <ChartCard title="Activity Overview">
              <ActivityBarChart data={activityData} />
            </ChartCard>
          </Grid>

          <Grid cols={[1, 1, 2]} gap="lg">
            <ChartCard title="Reading Progress">
              <ReadingProgressChart data={readingData} />
            </ChartCard>

            <ChartCard title="Journal">
              <Stack gap="md">
                <StatCard
                  label="Total Words"
                  value={data.journal.total_words.toLocaleString()}
                  footer={`Average ${data.journal.words_per_entry_average} words per entry`}
                />
                <StatCard
                  label="Entries"
                  value={data.journal.entries_count}
                  footer="Journal entries recorded"
                />
              </Stack>
            </ChartCard>
          </Grid>

          <Grid cols={[1, 1, 2]} gap="lg">
            <ChartCard title="Metrics" isLoading={trendsLoading} loadingLabel="Loading metrics…" autoHeight>
              {trends && trends.length > 0 ? (
                <Stack gap="md">
                  {trends.slice(0, 4).map((trend) => (
                    <Link
                      key={trend.domain}
                      href={`/statistics/${trend.domain}`}
                      className="group flex items-center justify-between rounded-xl border border-border/40 bg-background/40 p-3 transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-elevation2 motion-reduce:transform-none"
                    >
                      <div>
                        <p className="flex items-center gap-1 font-medium text-foreground">
                          {trend.metric}
                          <ArrowUpRight
                            aria-hidden="true"
                            className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          />
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Current: {trend.current}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        See detail
                      </span>
                    </Link>
                  ))}
                </Stack>
              ) : (
                <p className="text-sm text-muted-foreground">No metrics yet for this period.</p>
              )}
            </ChartCard>

            <ChartCard
              title="Insights"
              isLoading={insightsLoading}
              loadingLabel="Loading insights…"
              autoHeight
            >
              <Stack gap="md">
                {insights && insights.length > 0 ? (
                  insights.slice(0, 3).map((insight) => <InsightCard key={insight.id} insight={insight} />)
                ) : (
                  <p className="text-sm text-muted-foreground">No insights yet for this period.</p>
                )}
              </Stack>
            </ChartCard>
          </Grid>

          <p className="text-xs leading-relaxed text-muted-foreground">
            Previous-period comparisons and trend lines will appear here
            once the hub records per-day history (analytics backend). No
            chart on this page is estimated.
          </p>

          <StatisticsReports data={data} />

          {data.tasks.overdue > 0 ? (
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
              <strong>Attention needed:</strong> {data.tasks.overdue} task
              {data.tasks.overdue === 1 ? "" : "s"} overdue.
            </div>
          ) : null}
        </Stack>
      </Section>
    </Container>
  );
}
