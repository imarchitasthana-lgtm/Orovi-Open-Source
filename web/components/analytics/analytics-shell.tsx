"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  ChevronRight,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";
import {
  ANALYTICS_PRIVACY_STATEMENT,
  GROWTH_DIMENSION_LABEL,
  SCORE_BAND_LABEL,
  type GrowthDimension,
  type PersonalScoresBundle,
} from "@/lib/analytics";

/**
 * AnalyticsShell — top-of-page chrome for `/analytics`.
 *
 * Wraps a Card chrome with the period chip, navigation strip
 * (Overview / Report / Settings), and the ScoreSpectrum legend.
 * Children render inside `<CardContent>` after the chrome so the
 * page can compose any mix of personal-score tiles + insight
 * strip + empty state without the wrapper reacting to layout.
 *
 * Server-rendered against the pinned calendar; the buttons inside
 * are wired to `/analytics`, `/analytics/report`, and
 * `/analytics/settings` so the shell is bookmark-stable.
 */
export interface AnalyticsShellProps {
  bundle: PersonalScoresBundle;
  activeTab: "overview" | "report" | "settings";
  children: ReactNode;
}

export function AnalyticsShell({
  bundle,
  activeTab,
  children,
}: AnalyticsShellProps) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <Card className="border-border/30 bg-card/40 shadow-elevation1 ring-1 ring-inset ring-white/[0.04]">
        <CardHeader className="flex flex-col gap-6 border-b border-border/30 pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant="focus" className="gap-1.5 px-2 py-0 text-[10px] uppercase tracking-[0.18em]">
                <Sparkles aria-hidden="true" className="h-3 w-3" />
                Growth mirror
              </Badge>
              <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                {bundle.window_label}
              </span>
            </div>
            <CardTitle className="text-balance text-3xl font-semibold tracking-tight text-foreground">
              {pageTitle(activeTab)}
            </CardTitle>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {pageIntro(activeTab)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="gap-1.5">
              <Link href="/inbox/settings" prefetch={false}>
                <span className="text-xs">Inbox preferences</span>
              </Link>
            </Button>
            <Button asChild variant="default" size="sm" className="gap-1.5">
              <Link href="/analytics/report" prefetch={false}>
                Weekly report
                <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 pt-6">
          <nav
            aria-label="Analytics sections"
            className="flex flex-wrap items-center gap-2 rounded-full border border-border/30 bg-background/40 p-1"
          >
            {(
              [
                { key: "overview", href: "/analytics", label: "Overview" },
                { key: "report", href: "/analytics/report", label: "Weekly report" },
                { key: "settings", href: "/analytics/settings", label: "Settings" },
              ] as const
            ).map((tab) => {
              const active = tab.key === activeTab;
              return (
                <Link
                  key={tab.key}
                  href={tab.href}
                  prefetch={false}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition motion-safe:hover:-translate-y-0.5",
                    active
                      ? "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:bg-background/60 hover:text-foreground",
                  )}
                >
                  {tab.label}
                  <ChevronRight aria-hidden="true" className="h-3 w-3" />
                </Link>
              );
            })}
          </nav>

          <ScoreSpectrum />

          <Card className="border-dashed bg-background/40">
            <CardContent className="flex flex-col gap-2 px-5 py-4 text-xs leading-relaxed text-muted-foreground sm:flex-row sm:items-start sm:gap-3">
              <TrendingUp aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div className="flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/80">
                  Why these four scores
                </p>
                <p>{ANALYTICS_PRIVACY_STATEMENT}</p>
                <p className="mt-1.5">
                  Each score measures {(Object.keys(bundle.scores) as GrowthDimension[])
                    .map((dim) => GROWTH_DIMENSION_LABEL[dim].toLowerCase())
                    .join(", ")}
                  {" "}— together they answer <em>&ldquo;am I improving?&rdquo;</em>
                </p>
              </div>
            </CardContent>
          </Card>
        </CardContent>
      </Card>

      {children}
    </div>
  );
}

/**
 * ScoreSpectrum — calm grid legend of the four score bands.
 *
 * Surfaces the band ladder so the user reads the bands before any
 * numeric value. Renders the legend once at the top of the
 * analytics shell so the user calibrates their own expectations.
 */
function ScoreSpectrum() {
  const bands = [
    {
      band: "quiet_lately" as const,
      label: SCORE_BAND_LABEL.quiet_lately,
      range: "0–49",
      description: "Spending below typical cadence. Quiet is part of the rhythm.",
      tone: "Muted",
    },
    {
      band: "steady" as const,
      label: SCORE_BAND_LABEL.steady,
      range: "50–69",
      description: "Natural cadence. Sustain and recover — this is the design anchor.",
      tone: "Active",
    },
    {
      band: "strong_cadence" as const,
      label: SCORE_BAND_LABEL.strong_cadence,
      range: "70–89",
      description: "Above baseline. Useful for shipping — treat as a window.",
      tone: "Notice",
    },
    {
      band: "peak_momentum" as const,
      label: SCORE_BAND_LABEL.peak_momentum,
      range: "90+",
      description: "Rare. Celebrate briefly; don't anchor expectations here.",
      tone: "Celebrate",
    },
  ];

  return (
    <div
      aria-label="Score band legend"
      className="grid grid-cols-2 gap-2 sm:grid-cols-4"
    >
      {bands.map((entry) => (
        <div
          key={entry.band}
          className="rounded-lg border border-border/30 bg-background/40 p-3"
        >
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/80">
              {entry.label}
            </p>
            <span className="text-[10px] font-medium tracking-[0.18em] text-muted-foreground">
              {entry.range}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {entry.description}
          </p>
        </div>
      ))}
    </div>
  );
}

function pageTitle(tab: AnalyticsShellProps["activeTab"]): string {
  switch (tab) {
    case "overview":
      return "How are you improving?";
    case "report":
      return "Weekly report";
    case "settings":
      return "Growth intelligence controls";
  }
}

function pageIntro(tab: AnalyticsShellProps["activeTab"]): string {
  switch (tab) {
    case "overview":
      return "Four scores, one insight strip, full provenance. Orovi only compares you to your past self.";
    case "report":
      return "A calm summary of the week ending today. Score, pattern, change.";
    case "settings":
      return "Tune what the growth intelligence surfaces and how it shows up in your routine.";
  }
}
