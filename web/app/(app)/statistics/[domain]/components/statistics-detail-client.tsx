"use client";

import { useMemo, useState } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoading } from "@/components/ui/loading-states";
import { ApiErrorState } from "@/components/ui/error-states";
import { Container, Grid, Section, Stack } from "@/components/layout";
import {
  useStatisticsDetail,
  useStatisticsInsights,
  useStatisticsTimeline,
} from "@/hooks/use-statistics";
import type { TimeRange } from "@/lib/api/statistics";
import { StatisticsTimeRange } from "../../components/statistics-time-range";
import { InsightCard } from "../../components/insight-card";
import { ActivityTimeline } from "../../components/activity-timeline";
import { ChartCard } from "../../components/chart-card";

type ValidDomain = "tasks" | "journal" | "reading" | "ai";

const domainTitles: Record<ValidDomain, string> = {
  tasks: "Task Completion",
  journal: "Journal Activity",
  reading: "Reading Progress",
  ai: "AI Usage",
};

const domainDescriptions: Record<ValidDomain, string> = {
  tasks: "Track how many tasks you complete and how your completion rate changes over time.",
  journal: "See how consistently you journal and how your word count grows.",
  reading: "Follow pages read, books finished, and reading momentum.",
  ai: "Review how often you chat with Aroha and what patterns emerge.",
};

interface StatisticsDetailClientProps {
  domain: ValidDomain;
}

/**
 * Statistics drill-down (client).
 *
 * Shows the metric's real current value from the caller's data plus
 * rule-based insights and a real activity timeline. No previous-period
 * number, percent delta, or trend chart is drawn: the hub does not
 * record per-day history yet, so those would be fabricated.
 */
export function StatisticsDetailClient({ domain }: StatisticsDetailClientProps) {
  const [range, setRange] = useState<TimeRange>("month");
  const { data, isLoading, error, refetch } = useStatisticsDetail(domain, range);
  const { data: insights, isLoading: insightsLoading } = useStatisticsInsights(range);
  const { data: timeline, isLoading: timelineLoading } = useStatisticsTimeline(range, 20);

  const domainInsights = useMemo(() => {
    return (insights ?? []).filter(
      (insight) => insight.domain === domain || insight.domain === "productivity",
    );
  }, [insights, domain]);

  if (isLoading) {
    return (
      <Container>
        <Section density="comfortable">
          <PageHeader title={domainTitles[domain]} description="Loading detailed insights…" />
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
          <EmptyState
            title="No insights yet"
            description="Complete a task, write a journal entry, or add a book to see your statistics."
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
              title={domainTitles[domain]}
              description={domainDescriptions[domain]}
              back={{ href: "/statistics", label: "Insights" }}
            />
            <StatisticsTimeRange value={range} onChange={setRange} />
          </div>

          <Grid cols={[1, 1, 2]} gap="md">
            <StatCard
              label="Current"
              value={data.current}
              footer={`${data.metric} across this ${range === "all" ? "period" : range}`}
            />
            <div className="flex flex-col justify-center rounded-xl border border-border/40 bg-card/40 p-5 text-sm leading-relaxed text-muted-foreground">
              Previous-period comparisons and trend charts will appear here
              once the hub records per-day history. No number on this page is
              estimated.
            </div>
          </Grid>

          <ChartCard
            title="Insights"
            isLoading={insightsLoading}
            loadingLabel="Loading insights…"
            autoHeight
          >
            {domainInsights.length > 0 ? (
              <div className="grid gap-3 md:grid-cols-2">
                {domainInsights.map((insight) => (
                  <InsightCard key={insight.id} insight={insight} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No insights for this metric yet.</p>
            )}
          </ChartCard>

          <ChartCard
            title="Recent Activity"
            isLoading={timelineLoading}
            loadingLabel="Loading activity…"
            autoHeight
          >
            {timeline && timeline.length > 0 ? (
              <ActivityTimeline items={timeline} />
            ) : (
              <p className="text-sm text-muted-foreground">No activity for this metric yet.</p>
            )}
          </ChartCard>
        </Stack>
      </Section>
    </Container>
  );
}
