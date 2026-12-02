"use client";

import { useMemo } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { useJournalRecent } from "@/hooks/use-journal";
import { Container, Section, Stack } from "@/components/layout";
import { deriveTimeline } from "@/lib/journal";
import { TimelineList } from "@/components/journal";

/**
 * `/journal/timeline` — the life-timeline route.
 *
 * Pulls the recent entry list and groups it into chronological
 * arcs via `deriveTimeline`. Loading / empty / error are mutually
 * exclusive states; the empty copy is forward-moving.
 */

export default function JournalTimelinePage() {
  const { data: entries, isLoading, error } = useJournalRecent(50);
  const arcs = useMemo(() => deriveTimeline(entries ?? []), [entries]);

  return (
    <Container>
      <Section density="comfortable">
        <Stack gap="lg">
          <PageHeader
            title="Timeline"
            description="A long view of how your reflections connect."
            action={
              <Button asChild variant="outline">
                <Link href="/journal/today">Today</Link>
              </Button>
            }
          />

          {isLoading ? (
            <p role="status" aria-live="polite" className="text-sm text-muted-foreground">
              Loading your timeline…
            </p>
          ) : null}

          {error ? (
            <Card variant="panel" className="border-dashed">
              <CardContent role="alert" className="p-6 text-sm text-muted-foreground">
                Could not load your timeline. Try again in a moment.
              </CardContent>
            </Card>
          ) : null}

          {!isLoading && !error && arcs.length === 0 ? (
            <Card variant="panel" className="border-dashed">
              <CardContent className="p-6 text-sm text-muted-foreground">
                The timeline fills in as you write. Today&apos;s entry is a good start.
              </CardContent>
            </Card>
          ) : null}

          {!isLoading && !error && arcs.length > 0 ? (
            <TimelineList arcs={arcs} />
          ) : null}
        </Stack>
      </Section>
    </Container>
  );
}
