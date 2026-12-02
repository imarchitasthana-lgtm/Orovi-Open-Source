"use client";

import Link from "next/link";
import { BookOpen, NotebookPen, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EmptyHero, EmptyIllustrations } from "@/components/ui/empty-hero";
import { Card } from "@/components/ui/card";

/**
 * `<EmptyDashboard>` — single full-page empty state for brand-new
 * users. Per the redesign spec, we don't render seven tiny
 * empty-box surfaces for someone opening Orovi for the first time;
 * instead, this one calm screen points them at three meaningful
 * first steps. The container ruler is set by the parent
 * `<Container>` so the screen caps at `lg`.
 */
export interface EmptyDashboardProps {
  displayName?: string | null;
  className?: string;
}

export function EmptyDashboard({ displayName, className }: EmptyDashboardProps) {
  const firstName =
    displayName?.split(/\s+/)[0]?.replace(/[.,!?]+$/, "").trim() || null;

  return (
    <div
      data-testid="empty-dashboard"
      className={`space-y-6${className ? ` ${className}` : ""}`}
    >
      <EmptyHero
        eyebrow="Welcome to Orovi"
        title={firstName ? `Hi, ${firstName}.` : "Welcome in."}
        description="Three small steps create the rhythm. Pick one to start — the dashboard will fill itself in as you go."
        illustration={<EmptyIllustrations.Constellation />}
      >
        <ul className="mx-auto grid w-full max-w-3xl gap-3 sm:grid-cols-3">
          <StepCard
            number={1}
            icon={Plus}
            title="Capture your first priority"
            description="Add one thing you want to focus on today."
            cta={
              <Button asChild size="sm" iconLabel="Add a priority">
                <Link href="/tasks?new=1">Add priority</Link>
              </Button>
            }
          />
          <StepCard
            number={2}
            icon={NotebookPen}
            title="Write a short reflection"
            description="Two sentences is enough. The point is the moment of taking stock."
            cta={
              <Button asChild size="sm" variant="secondary" iconLabel="Write a reflection">
                <Link href="/journal">Start writing</Link>
              </Button>
            }
          />
          <StepCard
            number={3}
            icon={BookOpen}
            title="Add a book you're reading"
            description="Tell Orovi what you're currently reading so progress stays in view."
            cta={
              <Button asChild size="sm" variant="secondary" iconLabel="Add a book">
                <Link href="/reading?new=1">Add a book</Link>
              </Button>
            }
          />
        </ul>
      </EmptyHero>
    </div>
  );
}

function StepCard({
  number,
  icon: Icon,
  title,
  description,
  cta,
}: {
  number: number;
  icon: typeof Plus;
  title: string;
  description: string;
  cta: React.ReactNode;
}) {
  return (
    <li>
      <Card className="flex h-full flex-col gap-4 border-border/40 bg-card/60 p-5 text-left">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary"
          >
            {number}
          </span>
          <Icon aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">{title}</p>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
        <div className="mt-auto">{cta}</div>
      </Card>
    </li>
  );
}
