"use client";

import { ArrowRight, BookOpen, ListChecks, Sparkles, Wand2 } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { ProjectSummary } from "@/lib/projects";

/**
 * ProjectSummaryCard — composer for the workspace summary.
 *
 * Renders the 5-section `ProjectSummary` view-model:
 *   - status_line header
 *   - status_detail sections
 *   - completed_recent list
 *   - current_blockers sections
 *   - timeline_prediction section
 *   - next_actions list
 *
 * Pure presentational — accepts a pre-computed summary from the deriver.
 */
export interface ProjectSummaryCardProps {
  summary: ProjectSummary;
  className?: string;
}

export function ProjectSummaryCard({ summary, className }: ProjectSummaryCardProps) {
  return (
    <Card className={`border-border/30 bg-card/40 shadow-elevation1${className ? ` ${className}` : ""}`}>
      <CardContent className="space-y-6 pt-6">
        <Section
          kicker="Project status"
          tone="primary"
          variant="compact"
          icon={<BookOpen aria-hidden="true" className="h-3.5 w-3.5" />}
          body={summary.status_line}
        />

        {summary.status_detail.length > 0 ? (
          <Section
            kicker="What's next"
            tone="active"
            variant="sections"
            icon={<Wand2 aria-hidden="true" className="h-3.5 w-3.5" />}
            body=""
            sections={summary.status_detail}
          />
        ) : null}

        {summary.completed_recent.length > 0 ? (
          <Section
            kicker="Recently shipped"
            tone="celebrate"
            variant="list"
            icon={<Sparkles aria-hidden="true" className="h-3.5 w-3.5" />}
            body=""
            list={summary.completed_recent}
          />
        ) : null}

        {summary.current_blockers.length > 0 ? (
          <Section
            kicker="Blockers"
            tone="notice"
            variant="sections"
            body=""
            sections={summary.current_blockers}
          />
        ) : null}

        <Section
          kicker="Timeline prediction"
          tone="muted"
          variant="cta"
          body=""
          sections={[summary.timeline_prediction]}
        />

        {summary.next_actions.length > 0 ? (
          <Section
            kicker="Next three actions"
            tone="active"
            variant="list"
            icon={<ListChecks aria-hidden="true" className="h-3.5 w-3.5" />}
            body=""
            list={summary.next_actions}
          />
        ) : null}

        <footer className="border-t border-border/30 pt-4 text-[11px] text-muted-foreground">
          <p>
            Generated {summary.generated_at} · Status derives from milestone rollup +
            deadline proximity.
          </p>
        </footer>
      </CardContent>
    </Card>
  );
}

function Section({
  kicker,
  tone,
  variant,
  body,
  sections,
  list,
  icon,
}: {
  kicker: string;
  tone: "primary" | "active" | "muted" | "notice" | "celebrate";
  variant: "compact" | "list" | "sections" | "cta";
  body?: string;
  sections?: ProjectSummary["status_detail"];
  list?: ProjectSummary["completed_recent"];
  icon?: React.ReactNode;
}) {
  return (
    <section
      aria-label={kicker}
      className={`rounded-lg border p-4 ${TONE_CLASS[tone]}`}
    >
      <div className="flex items-center gap-2">
        <Badge variant={TONE_BADGE[tone]} className="text-[10px] uppercase tracking-[0.18em]">
          {icon}
          {kicker}
        </Badge>
      </div>

      {variant === "compact" && body ? (
        <p className="mt-2 text-sm leading-relaxed text-foreground/90">{body}</p>
      ) : null}

      {variant === "list" && list && list.length > 0 ? (
        <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-foreground/90">
          {list.map((entry, i) => (
            <li key={i} className="flex items-start gap-2">
              <span aria-hidden="true" className="mt-1.5 inline-block h-1 w-1 shrink-0 rounded-full bg-primary" />
              <span>{entry}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {variant === "sections" && sections && sections.length > 0 ? (
        <div className="mt-3 space-y-3">
          {sections.map((entry, i) => (
            <article key={i} className="border-l-2 border-border/40 pl-3">
              <h3 className="text-sm font-semibold text-foreground">{entry.headline}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{entry.body}</p>
              {entry.cta ? (
                <Button asChild variant="ghost" size="sm" className="mt-1 h-7 px-2 text-xs">
                  <Link href={entry.cta.href} prefetch={false}>
                    {entry.cta.label}
                  </Link>
                </Button>
              ) : null}
            </article>
          ))}
        </div>
      ) : null}

      {variant === "cta" && sections && sections.length > 0 ? (
        <div className="mt-3 space-y-3">
          {sections.map((entry, i) => (
            <article key={i} className="rounded-md border border-border/30 bg-background/40 p-3">
              <h3 className="text-sm font-semibold text-foreground">{entry.headline}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{entry.body}</p>
              {entry.cta ? (
                <Button asChild variant="ghost" size="sm" className="mt-2 h-7 gap-1.5 px-2 text-xs">
                  <Link href={entry.cta.href} prefetch={false}>
                    {entry.cta.label}
                    <ArrowRight aria-hidden="true" className="h-3 w-3" />
                  </Link>
                </Button>
              ) : null}
            </article>
          ))}
        </div>
      ) : null}
    </section>
  );
}

const TONE_CLASS = {
  primary: "border-primary/30 bg-primary/[0.04]",
  active: "border-primary/20 bg-card/40",
  muted: "border-border/30 bg-background/40",
  notice: "border-amber-300/30 bg-amber-300/[0.04]",
  celebrate: "border-emerald-300/30 bg-emerald-300/[0.04]",
} as const;

const TONE_BADGE = {
  primary: "focus",
  active: "focus",
  muted: "secondary",
  notice: "default",
  celebrate: "success",
} as const;
