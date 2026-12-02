"use client";

import { PageLoading } from "@/components/ui/loading-states";
import { ApiErrorState } from "@/components/ui/error-states";
import { PageHeader } from "@/components/ui/page-header";
import { Container, Section } from "@/components/layout";
import { MemorySearchBar } from "@/components/memory";
import { useMemories } from "@/hooks/use-memories";

/**
 * Memory Center — search.
 *
 * Searches the caller's real hub memories. The list is computed
 * locally via `deriveMemorySearch` from the loaded rows; the old
 * fixture-based example explainer is gone — a "why am I seeing
 * this?" explainer belongs to the recommendation backend, not a
 * canned demo card.
 */
export default function MemorySearchPage() {
  const { data: memories, isLoading, error, refetch } = useMemories();

  if (isLoading) {
    return (
      <Container>
        <Section density="comfortable">
          <PageHeader title="Memory search" description="Loading your memories…" />
          <PageLoading label="Fetching memories…" />
        </Section>
      </Container>
    );
  }

  if (error) {
    return (
      <Container>
        <Section density="comfortable">
          <PageHeader title="Memory search" description="We couldn't load your memories." />
          <ApiErrorState error={error} onRetry={refetch} />
        </Section>
      </Container>
    );
  }

  return (
    <Container>
      <Section density="comfortable">
        <PageHeader
          title="Memory search"
          description="Search across every fact Orovi has learned about you. Field-weighted results show exactly why a memory matched."
        />
        <MemorySearchBar memories={memories ?? []} />
      </Section>
    </Container>
  );
}
