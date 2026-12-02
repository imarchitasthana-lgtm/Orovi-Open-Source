"use client";

import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoading } from "@/components/ui/loading-states";
import { ApiErrorState } from "@/components/ui/error-states";
import { PageHeader } from "@/components/ui/page-header";
import { Container, Section, Stack } from "@/components/layout";
import { MemoryReviewCard } from "@/components/journal";
import { useArchiveMemory, useMemories } from "@/hooks/use-memories";
import type { Memory } from "@/lib/api/memories";
import type { MemoryCategory } from "@/lib/journal";

/**
 * `/journal/memory` — Memory Bank.
 *
 * Lists the caller's real AI memories from the hub. Archiving is
 * wired to the hub's archive endpoint (archive-not-delete, so the
 * action is reversible server-side). The hub's category vocabulary
 * differs from the journal's review categories, so the filter tabs
 * reflect the hub categories that actually exist in the bank.
 */

const ALL_CATEGORY = "all" as const;
type FilterCategory = typeof ALL_CATEGORY | string;

/**
 * Hub memory category → journal review category. The two vocabularies
 * overlap only partially; unmapped categories fall back to "moment"
 * so the card always renders a label the review surface knows.
 */
function hubCategoryToJournalCategory(hubCategory: string): MemoryCategory {
  switch (hubCategory) {
    case "goal":
      return "goal";
    case "project":
    case "business":
      return "project";
    case "book":
    case "school":
    case "sport":
      return "lesson";
    default:
      return "moment";
  }
}

function buildFilterTabs(memories: Memory[]): { key: FilterCategory; label: string }[] {
  const categories = Array.from(new Set(memories.map((m) => m.source))).sort();
  return [
    { key: ALL_CATEGORY, label: "All" },
    ...categories.map((category) => ({ key: category, label: category })),
  ];
}

export default function MemoryBankPage() {
  const { data: memories, isLoading, error, refetch } = useMemories();
  const archiveMemory = useArchiveMemory();
  const [filter, setFilter] = useState<FilterCategory>(ALL_CATEGORY);

  const rows = memories ?? [];
  const tabs = useMemo(() => buildFilterTabs(rows), [rows]);

  const visible = useMemo(
    () => (filter === ALL_CATEGORY ? rows : rows.filter((m) => m.source === filter)),
    [filter, rows],
  );

  if (isLoading) {
    return (
      <Container>
        <Section density="comfortable">
          <PageHeader title="Memory bank" description="Loading your memories…" />
          <PageLoading label="Fetching memories…" />
        </Section>
      </Container>
    );
  }

  if (error) {
    return (
      <Container>
        <Section density="comfortable">
          <PageHeader title="Memory bank" description="We couldn't load your memories." />
          <ApiErrorState error={error} onRetry={refetch} />
        </Section>
      </Container>
    );
  }

  return (
    <Container>
      <Section density="comfortable">
        <Stack gap="lg">
          <PageHeader
            title="Memory bank"
            description="Everything Orovi has learned about you. You control every entry — archiving is reversible on the hub."
          />

          {rows.length === 0 ? (
            <Card variant="panel">
              <CardContent className="p-0">
                <EmptyState
                  title="No memories yet"
                  description="As you journal and chat, Orovi records what it learns here. You review and archive every entry."
                />
              </CardContent>
            </Card>
          ) : (
            <>
              <div
                role="tablist"
                aria-label="Filter memories by source"
                className="flex flex-wrap gap-2"
              >
                {tabs.map((tab) => (
                  <button
                    key={tab.key}
                    role="tab"
                    aria-selected={filter === tab.key}
                    onClick={() => setFilter(tab.key)}
                    className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  >
                    <Badge variant={filter === tab.key ? "default" : "outline"} className="capitalize">
                      {tab.label}
                      {tab.key !== ALL_CATEGORY ? (
                        <span className="ml-1 text-[10px] opacity-70">
                          ({rows.filter((m) => m.source === tab.key).length})
                        </span>
                      ) : null}
                    </Badge>
                  </button>
                ))}
              </div>

              {visible.length === 0 ? (
                <Card variant="panel">
                  <CardContent className="p-0">
                    <EmptyState
                      title="No memories match this filter"
                      description="Pick a different source to keep reviewing."
                    />
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {visible.map((memory) => (
                    <MemoryReviewCard
                      key={memory.id}
                      memory={{
                        id: memory.id,
                        category: hubCategoryToJournalCategory(memory.source),
                        title: memory.title,
                        body: memory.description,
                        source_entry_id: "",
                        source_entry_date: memory.created_at,
                        verified_at: memory.created_at,
                        confidence: memory.importance,
                      }}
                      onDelete={(id) => archiveMemory.mutate(id)}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </Stack>
      </Section>
    </Container>
  );
}
