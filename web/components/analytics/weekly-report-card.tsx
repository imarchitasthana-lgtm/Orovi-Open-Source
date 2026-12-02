"use client";

import { ArrowRight, BookOpen, ListChecks, Sparkles } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";
import type { WeeklyReport, WeeklyReportSection } from "@/lib/analytics";

/**
 * WeeklyReportCard — composer for the Monday-morning brief.
 *
 * Renders the seven sections of a `WeeklyReport` as stacked
 * bands inside one Card. Each section has:
 *   - a small kicker (uppercase tracker + icon)
 *   - the section list
 *   - a divider before the following section
 *
 * "Quiet" weeks surface a warm band; "strong" weeks an emerald
 * band. Both render the band colour together with text so colour
 * is never load-bearing.
 */
export interface WeeklyReportCardProps {
  report: WeeklyReport;
  className?: string;
}

export function WeeklyReportCard({ report, className }: WeeklyReportCardProps) {
  return (
    <Card className={cn("border-border/30 bg-card/40 shadow-elevation1 ring-1 ring-inset ring-white/[0.04]", className)}>
      <CardContent className="space-y-6 pt-6">
        <Section
          kicker="Monday brief"
          tone="primary"
          variant="compact"
          icon={<BookOpen aria-hidden="true" className="h-3.5 w-3.5" />}
          body={report.section_intro}
        />

        {report.highlights.length > 0 ? (
          <Section
            kicker="Wins"
            tone="muted"
            icon={<Sparkles aria-hidden="true" className="h-3.5 w-3.5" />}
            variant="list"
            body=""
            list={report.highlights}
          />
        ) : null}

        {report.progress.length > 0 ? (
          <Section
            kicker="Progress"
            tone="active"
            variant="sections"
            icon={<ListChecks aria-hidden="true" className="h-3.5 w-3.5" />}
            body=""
            sections={report.progress}
          />
        ) : null}

        {report.challenges.length > 0 ? (
          <Section
            kicker="Challenges"
            tone="notice"
            variant="sections"
            body=""
            sections={report.challenges}
          />
        ) : null}

        {report.patterns.length > 0 ? (
          <Section
            kicker="Patterns"
            tone="muted"
            variant="sections"
            body=""
            sections={report.patterns}
          />
        ) : null}

        {report.recommended_changes.length > 0 ? (
          <Section
            kicker="One change for the week ahead"
            tone="primary"
            variant="cta"
            body=""
            sections={report.recommended_changes}
          />
        ) : null}

        {report.next_week_priorities.length > 0 ? (
          <Section
            kicker="Next-week priorities"
            tone="active"
            variant="list"
            body=""
            list={report.next_week_priorities}
          />
        ) : null}

        <footer className="border-t border-border/30 pt-4 text-[11px] text-muted-foreground">
          <p>Generated {report.generated_at} · Weekly compare = current vs last</p>
        </footer>
      </CardContent>
    </Card>
  );
}

function Section({
  kicker,
  body,
  tone,
  variant,
  list,
  sections,
  icon,
}: {
  kicker: string;
  body?: string;
  tone: "primary" | "active" | "muted" | "notice" | "celebrate";
  variant: "compact" | "list" | "sections" | "cta";
  list?: string[];
  sections?: WeeklyReportSection[];
  icon?: React.ReactNode;
}) {
  return (
    <section
      aria-label={kicker}
      className={cn(
        "rounded-lg border p-4",
        TONE_CLASS[tone],
      )}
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
