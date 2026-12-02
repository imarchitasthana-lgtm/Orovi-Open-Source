"use client";

import Link from "next/link";
import { useMemo } from "react";
import { NotebookPen, Sparkle, Target } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Container, Section, Stack } from "@/components/layout";
import { useJournalRecent } from "@/hooks/use-journal";
import { formatDate } from "@/lib/utils/date";
import {
  deriveInsights,
  deriveReflectionPrompt,
  deriveTimeline,
  type JournalInsight,
} from "@/lib/journal";
import { useMemories } from "@/hooks/use-memories";

import {
  ReflectionPromptCard,
  TimelineList,
} from "@/components/journal";

/**
 * `/journal` — Journal Dashboard.
 *
 * Replaces the previous redirect. Reads as:
 *   1. Header + AI coach banner.
 *   2. Reflection prompt card — the single forward-moving call.
 *   3. Recent entries strip.
 *   4. Top insights.
 *   5. Memory bank preview (link to /journal/memory).
 *   6. Timeline arcs.
 *
 * Loading / empty / error states are mutually exclusive. The hook
 * treats `error` as a distinct branch from empty so retries are
 * offered, not empty CTAs.
 */

export default function JournalHomePage() {
  const { data: entries, isLoading, error } = useJournalRecent(20);
  const now = useMemo(() => new Date(), []);

  // Use the recent entries list. Empty handling lives at the
  // route level so loading + error + empty are never co-rendered.
  const recentEntries = entries ?? [];

  const prompt = useMemo(
    () => deriveReflectionPrompt(recentEntries, now),
    [recentEntries, now],
  );

  // Memory-derived celebration cues need a JournalMemory shape the hub
  // doesn't provide; deriving from entries alone keeps every shown
  // insight grounded in real data.
  const insights = useMemo<JournalInsight[]>(
    () => deriveInsights(recentEntries, now),
    [recentEntries, now],
  );
  const arcs = useMemo(() => deriveTimeline(recentEntries), [recentEntries]);

  if (isLoading) {
    return (
      <Container>
        <Section density="comfortable">
          <PageHeader title="Journal" description="Loading your reflections…" />
          <p role="status" aria-live="polite" className="text-sm text-muted-foreground">
            Loading your journal…
          </p>
        </Section>
      </Container>
    );
  }

  if (error) {
    return (
      <Container>
        <Section density="comfortable">
          <PageHeader title="Journal" description="Today’s entry" />
          <Card variant="panel" className="border-dashed">
            <CardContent role="alert" className="flex flex-col gap-3 text-sm">
              <p className="font-medium text-foreground">Could not load your journal.</p>
              <p className="text-muted-foreground">{error.message}</p>
              <div>
                <Button asChild variant="outline">
                  <Link href="/journal">Retry</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </Section>
      </Container>
    );
  }

  if (recentEntries.length === 0) {
    return (
      <Container>
        <Section density="comfortable">
          <PageHeader
            title="Journal"
            description="A private notebook for what matters."
            action={
              <Button asChild>
                <Link href="/journal/today">Open today’s entry</Link>
              </Button>
            }
          />
          <Stack gap="lg">
            <ReflectionPromptCard prompt={prompt} eyebrow="Your story starts here" />
            <EmptyState
              icon={NotebookPen}
              title="Capture your thoughts"
              description="Orovi will surface patterns as you write — the first entry is the start of something."
              action={
                <Button asChild>
                  <Link href="/journal/today">Open today’s entry</Link>
                </Button>
              }
            />
          </Stack>
        </Section>
      </Container>
    );
  }

  const topInsight = insights[0] ?? null;
  const recentTop = recentEntries.slice(0, 4);

  return (
    <Container>
      <Section density="comfortable">
        <Stack gap="lg">
          <PageHeader
            title="Journal"
            description={`${recentEntries.length} reflections on file`}
            action={
              <Button asChild variant="outline">
                <Link href="/journal/today">Open today’s entry</Link>
              </Button>
            }
          />

          <CoachBanner insight={topInsight} entryCount={recentEntries.length} />

          <ReflectionPromptCard prompt={prompt} />

          <Card variant="panel">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base">Recent</CardTitle>
                <Badge variant="outline" className="bg-transparent text-[10px]">
                  {recentTop.length} of {recentEntries.length}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {recentTop.map((entry) => {
                const preview = entry.content.split("\n")[0] ?? "";
                const date = formatDate(entry.entry_date);
                return (
                  <Link
                    key={entry.id}
                    href={`/journal/${entry.id}`}
                    className="group flex items-baseline justify-between gap-3 rounded-lg border border-border/60 bg-card/40 p-3 transition-all duration-150 ease-out hover:border-primary/30 hover:bg-card"
                  >
                    <span className="line-clamp-1 text-sm text-foreground">
                      {preview || <span className="italic text-muted-foreground">Empty entry</span>}
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground">{date}</span>
                  </Link>
                );
              })}
              <div className="mt-2 text-right">
                <Button asChild variant="ghost" size="sm">
                  <Link href="/journal/recent">View all →</Link>
                </Button>
              </div>
            </CardContent>
          </Card>

          <InsightsRow insights={insights.slice(0, 3)} />

          <MemoryBankPreview />

          <Card variant="panel">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base">Timeline</CardTitle>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/journal/timeline">Full timeline →</Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <TimelineList arcs={arcs.slice(0, 4)} />
            </CardContent>
          </Card>
        </Stack>
      </Section>
    </Container>
  );
}

interface CoachBannerProps {
  insight: JournalInsight | null;
  entryCount: number;
}

function CoachBanner({ insight, entryCount }: CoachBannerProps) {
  return (
    <Card variant="panel" className="relative overflow-hidden">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
          <Sparkle aria-hidden="true" className="h-3.5 w-3.5" />
          Coach
        </div>
        <CardTitle className="text-xl">
          {insight ? insight.headline : "Capture one sentence today."}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        {insight ? <p className="text-sm text-muted-foreground">{insight.body}</p> : null}
        <Badge variant="outline" className="ml-auto bg-transparent text-[10px]">
          {entryCount} reflections
        </Badge>
      </CardContent>
    </Card>
  );
}

interface InsightsRowProps {
  insights: JournalInsight[];
}

function InsightsRow({ insights }: InsightsRowProps) {
  if (insights.length === 0) return null;
  return (
    <section aria-label="Journal insights" className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <h2 className="text-base font-semibold tracking-tight text-foreground">
          Coach
        </h2>
        <Badge variant="outline" className="bg-transparent text-[10px]">
          {insights.length}
        </Badge>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {insights.map((insight) => (
          <Card key={`${insight.category}-${insight.headline}`} variant="panel" className="p-4">
            <Badge variant="outline" className="self-start bg-transparent text-[10px] capitalize">
              {insight.category}
            </Badge>
            <p className="mt-2 text-sm font-semibold text-foreground">{insight.headline}</p>
            <p className="mt-1 text-xs text-muted-foreground">{insight.body}</p>
          </Card>
        ))}
      </div>
    </section>
  );
}

function MemoryBankPreview() {
  const { data: memories, isLoading } = useMemories();
  const rows = memories ?? [];

  return (
    <Card variant="panel" className="border-dashed">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">What Orovi remembers</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              {isLoading
                ? "Checking your memory bank…"
                : `${rows.length} memor${rows.length === 1 ? "y" : "ies"} ready to verify or remove.`}
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/journal/memory">Review →</Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        {rows.slice(0, 3).map((memory) => (
          <Badge key={memory.id} variant="secondary" className="capitalize">
            {memory.title}
          </Badge>
        ))}
      </CardContent>
    </Card>
  );
}
