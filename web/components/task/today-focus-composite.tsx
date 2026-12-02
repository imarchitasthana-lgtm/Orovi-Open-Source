"use client";

import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyHero } from "@/components/ui/empty-hero";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils/cn";
import { Stack } from "@/components/layout/stack";
import { formatTaskMetadata } from "@/lib/utils/tasks";
import type { Task } from "@/lib/api/tasks";

import { EnergyChip } from "./energy-chip";
import { inferEnergy } from "@/lib/tasks/energy-classification";
import type { FocusRecommendation } from "@/lib/tasks/focus-recommendation";

/**
 * `<TodayFocusComposite>` — the AI-curated focus ladder.
 *
 * Renders the picker output as a calm hero with:
 *   - The "why moved" headline at the top (Orovi's reasoning)
 *   - A primary ladder of up to 3 priority cards (larger surface)
 *   - A secondary rail of up to 3 cards (smaller, supplementary)
 *   - A hidden-count hint below the rail to manage expectations
 *
 * Empty state consumes the canonical `<EmptyHero>` so copy is
 * consistent with the rest of the app's voids.
 */

export interface TodayFocusCompositeProps {
  focus: FocusRecommendation | null;
  isLoading?: boolean;
  className?: string;
  onPrimaryAction?: (task: Task) => void;
  onSecondaryAction?: (task: Task) => void;
}

export function TodayFocusComposite({
  focus,
  isLoading = false,
  className,
  onPrimaryAction,
  onSecondaryAction,
}: TodayFocusCompositeProps) {
  if (isLoading) return <LoadingState className={className} />;
  if (!focus) return <EmptyHero title="Orovi is warming up" description="Your focus ladder will appear in a moment." />;

  if (focus.primary.length === 0) {
    return (
      <EmptyHero
        title="You're clear for the day"
        description={
          focus.ladder.length === 0
            ? "Open work is empty. Add a task or step away with intention."
            : "Everything important is already done or queued for a quieter day."
        }
      />
    );
  }

  return (
    <Stack gap="lg" className={cn(className)}>
      <FocusHeader whyMoved={focus.whyMoved} hiddenCount={focus.hiddenCount} />

      <div
        className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
        aria-label="Primary focus ladder"
      >
        {focus.primary.map((task) => (
          <PrimaryTaskCard
            key={task.id}
            task={task}
            onAction={onPrimaryAction}
          />
        ))}
      </div>

      {focus.secondary.length > 0 ? (
        <section aria-label="Secondary focus rail" className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              If time allows
            </h2>
            <Badge variant="outline" className="bg-transparent">
              {focus.secondary.length}
            </Badge>
          </div>
          <ul className="grid gap-2" role="list">
            {focus.secondary.map((task) => (
              <SecondaryTaskLink key={task.id} task={task} />
            ))}
          </ul>
        </section>
      ) : null}
    </Stack>
  );
}

interface FocusHeaderProps {
  whyMoved: string | null;
  hiddenCount: number;
}

function FocusHeader({ whyMoved, hiddenCount }: FocusHeaderProps) {
  return (
    <header className="space-y-2">
      <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-primary">
        <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
        <span>Today&apos;s focus</span>
      </div>
      <h1 className="font-sans text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
        {whyMoved ?? "Orovi put three things at the top for you."}
      </h1>
      <p className="text-sm text-muted-foreground">
        {hiddenCount > 0
          ? `${hiddenCount} more task${hiddenCount === 1 ? " stays" : "s stay"} hidden until you need them.`
          : "Nothing else weighing you down."}
      </p>
    </header>
  );
}

interface PrimaryTaskCardProps {
  task: Task;
  onAction?: (task: Task) => void;
}

function PrimaryTaskCard({ task, onAction }: PrimaryTaskCardProps) {
  const metadata = formatTaskMetadata(task);
  const energy = inferEnergy(task);
  return (
    <Card variant="panel-elevated" className="flex h-full flex-col">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Badge variant="default" aria-label="Primary focus">
            <Sparkles aria-hidden="true" className="mr-1 h-3 w-3" />
            Focus
          </Badge>
          {energy ? <EnergyChip energy={energy} /> : null}
        </div>
        <CardTitle className="text-lg font-medium text-foreground">{task.title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">
        {task.description ? (
          <p className="line-clamp-2 text-sm text-muted-foreground">{task.description}</p>
        ) : null}
        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <span className="text-xs text-muted-foreground">
            {metadata ?? "no deadline set"}
          </span>
          <Button asChild size="default" aria-label={`Open ${task.title}`}>
            <Link href={`/tasks/${task.id}`}>
              Open
              <ArrowRight aria-hidden="true" className="h-3 w-3" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

interface SecondaryTaskLinkProps {
  task: Task;
}

function SecondaryTaskLink({ task }: { task: Task }) {
  // Accept Link so keyboard navigation can hit the row, mouse users
  // get nav semantics, and screen-readers announce the destination.
  const metadata = formatTaskMetadata(task);
  const energy = inferEnergy(task);
  return (
    <li>
      <Link
        href={`/tasks/${task.id}`}
        className={cn(
          "group flex items-center gap-3 rounded-xl border border-border/40 bg-card/40 px-4 py-3 transition-colors duration-150",
          "hover:border-primary/30 hover:bg-card/80",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        )}
      >
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 flex-none rounded-full bg-muted-foreground/40 group-hover:bg-primary"
        />
        <div className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-foreground">
            {task.title}
          </span>
          <span className="block truncate text-xs text-muted-foreground">
            {metadata ?? "open"}
          </span>
        </div>
        {energy ? <EnergyChip energy={energy} /> : null}
      </Link>
    </li>
  );
}

function LoadingState({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex items-center gap-3 rounded-xl border border-border/40 bg-card/40 px-4 py-6",
        className,
      )}
    >
      <Spinner aria-hidden="true" className="h-4 w-4" />
      <span className="text-sm text-muted-foreground">Working out what matters today…</span>
    </div>
  );
}
