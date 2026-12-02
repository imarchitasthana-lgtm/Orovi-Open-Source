"use client";

import { PageLoading } from "@/components/ui/loading-states";
import { ApiErrorState } from "@/components/ui/error-states";
import { PageHeader } from "@/components/ui/page-header";
import { Container, Section } from "@/components/layout";
import { MemoryDashboard } from "@/components/memory";
import { useMemories } from "@/hooks/use-memories";
import type { Metadata } from "next";

/**
 * Memory Center — top-level page.
 *
 * Renders the caller's real AI memories from the hub (`ai_memory`
 * table, archive-not-delete). Nothing is seeded: a fresh account's
 * memory bank is genuinely empty until Orovi learns something.
 */

export default function MemoryHomePage() {
  const { data: memories, isLoading, error, refetch } = useMemories();

  if (isLoading) {
    return (
      <Container>
        <Section density="comfortable">
          <PageHeader title="Memory Center" description="Loading your memory bank…" />
          <PageLoading label="Fetching memories…" />
        </Section>
      </Container>
    );
  }

  if (error) {
    return (
      <Container>
        <Section density="comfortable">
          <PageHeader title="Memory Center" description="We couldn't load your memories." />
          <ApiErrorState error={error} onRetry={refetch} />
        </Section>
      </Container>
    );
  }

  return (
    <MemoryDashboard
      memories={memories ?? []}
      // The hub does not yet produce memory suggestions — the
      // extraction pipeline writes memories directly. No invented
      // "Orovi wants to remember" cards are shown.
      suggestions={[]}
      // No personality row is stored yet; the card shows an honest
      // "not set" state instead of a fabricated style.
      personality={null}
      privacyMode="standard"
    />
  );
}
