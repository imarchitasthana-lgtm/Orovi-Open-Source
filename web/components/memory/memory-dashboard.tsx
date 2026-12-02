"use client";

import { Sparkles } from "lucide-react";

import { cn } from "@/lib/utils/cn";

import {
  deriveMemoryEmptyState,
  deriveMemoryInsights,
  deriveMemoryTimeline,
  MEMORY_INSIGHT_CATEGORY_LABEL,
  PRIVACY_MODE_LABEL,
  type MemorySuggestion,
  type MemoryTimelineMoment,
  type Personality,
  type PrivacyMode,
  type Memory,
  type MemoryInsight,
} from "@/lib/memory";

import { MemoryCard } from "./memory-card";
import { MemoryControlsCard } from "./memory-controls-card";
import { MemorySearchBar } from "./memory-search-bar";
import { MemorySuggestionCard } from "./memory-suggestion-card";
import { MemoryTimelineSection } from "./memory-timeline-section";
import { PersonalityCard } from "./personality-card";
import { PersonalityIndicator } from "./personality-indicator";

/**
 * Memory Center — top-level composite.
 *
 * Server-safe. Composes the insight strip, personality card,
 * privacy controls, pending suggestions, the searchable bank,
 * and the timeline. The composite is empty-aware — when the
 * active bank has no memories AND no suggestions, it renders
 * the forward-moving empty state instead of empty shelves.
 *
 * The dashboard does NOT own its own state. The page route
 * supplies the seed data via fixtures today; the live hook
 * (`use-memory`) will pass the same shape once the hub
 * endpoint lands.
 */
export function MemoryDashboard({
  memories,
  suggestions,
  personality,
  privacyMode,
  className,
}: {
  memories: Memory[];
  suggestions: MemorySuggestion[];
  /** Real personality from the backend, or null when none is stored
   *  yet — the card renders an honest "not set" state instead of
   *  inventing a style. */
  personality: Personality | null;
  privacyMode: PrivacyMode;
  className?: string;
}) {
  const activeMemories = memories.filter((m) => !m.archived);
  const pending = suggestions.filter((s) => s.status === "pending");
  const empty = deriveMemoryEmptyState({ memories, suggestions });
  const now = new Date();

  const insights: MemoryInsight[] = activeMemories.length > 0
    ? deriveMemoryInsights(activeMemories, now)
    : [];
  const timeline: MemoryTimelineMoment[] = activeMemories.length > 0
    ? deriveMemoryTimeline(activeMemories, now)
    : [];

  if (activeMemories.length === 0 && pending.length === 0) {
    return (
      <section
        className={cn(
          "rounded-2xl border border-dashed border-primary/30 bg-primary/5 p-10 text-center shadow-sm",
          className,
        )}
        aria-label={empty.headline}
      >
        <p className="text-xs uppercase tracking-wide text-primary">{empty.eyebrow}</p>
        <h2 className="mt-2 text-2xl font-semibold text-foreground">{empty.headline}</h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground">{empty.body}</p>
        <a
          href={empty.cta_href}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-all motion-safe:hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          {empty.cta_label}
        </a>
      </section>
    );
  }

  return (
    <div className={cn("space-y-6", className)}>
      <section aria-label="Insights" className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {insights.length === 0 ? (
          <article className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground shadow-sm md:col-span-2 xl:col-span-3">
            <p className="flex items-center gap-2 font-medium text-foreground">
              <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
              Gathering signals
            </p>
            <p className="mt-1">
              Patterns will surface as Orovi observes more of your writing, tasks, and conversations.
              Currently {activeMemories.length} active {activeMemories.length === 1 ? "memory" : "memories"} in the bank.
            </p>
          </article>
        ) : (
          insights.map((insight) => (
            <article
              key={insight.id}
              className="rounded-xl border border-border bg-card p-4 shadow-sm"
            >
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                {MEMORY_INSIGHT_CATEGORY_LABEL[insight.category]}
              </p>
              <h3 className="mt-1 font-medium leading-tight text-foreground">{insight.headline}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{insight.body}</p>
              {insight.cta_href ? (
                <a
                  href={insight.cta_href}
                  className="mt-2 inline-block text-xs text-primary underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-none"
                >
                  {insight.cta_label}
                </a>
              ) : null}
            </article>
          ))
        )}
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {personality ? (
          <PersonalityCard personality={personality} />
        ) : (
          <article
            className="rounded-xl border border-dashed border-border bg-card/40 p-5"
            aria-label="Personality not set"
          >
            <h3 className="font-medium leading-tight text-foreground">How Orovi sounds</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              No communication or planning style is stored yet. Set one in
              <a href="/memory/personality" className="text-primary underline-offset-2 hover:underline"> Personality</a>.
            </p>
          </article>
        )}
        <MemoryControlsCard current={privacyMode} />
        <PersonalityIndicator
          label={null}
          value={`Mode: ${PRIVACY_MODE_LABEL[privacyMode]}`}
        />
      </section>

      {pending.length > 0 ? (
        <section aria-label="Pending suggestions">
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-foreground">Orovi wants to remember</h2>
            <a className="text-xs text-primary underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-none" href="/memory/suggestions">
              Approve or reject →
            </a>
          </header>
          <ul className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
            {pending.slice(0, 4).map((suggestion) => (
              <li key={suggestion.id}>
                <MemorySuggestionCard suggestion={suggestion} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-label="Memory bank" className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-foreground">Memory bank</h2>
            <p className="text-xs text-muted-foreground">
              {activeMemories.length} active {activeMemories.length === 1 ? "memory" : "memories"}
            </p>
          </header>
          <ul className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            {activeMemories.map((memory) => (
              <li key={memory.id}>
                <MemoryCard memory={memory} onEditHref="/memory/controls" onArchiveHref="/memory/controls" />
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-4">
          <MemorySearchBar memories={activeMemories} />
          <MemoryTimelineSection moments={timeline} />
        </div>
      </section>
    </div>
  );
}
