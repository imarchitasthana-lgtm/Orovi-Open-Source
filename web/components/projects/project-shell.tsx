"use client";

import Link from "next/link";
import { ArrowUpRight, Sparkles, Star } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";
import {
  PROJECTS_PRIVACY_STATEMENT,
  PROJECT_HEALTH_LABEL,
  PROJECT_STATUS_LABEL,
  type Project,
  type ProjectHealth,
} from "@/lib/projects";

/**
 * ProjectShell — page chrome for `/projects/*`.
 *
 * Renders the period chip + section tabs + a "Why this score?"
 * privacy disclosure banner. Children render below the chrome
 * so each route composes its own body (home grid, [id] workspace,
 * /templates, /settings).
 */
export interface ProjectShellProps {
  activeTab: "overview" | "templates" | "settings";
  totalCount?: number;
  healthSummary?: { healthy: number; needs_attention: number; at_risk: number } | null;
  children: React.ReactNode;
}

export function ProjectShell({
  activeTab,
  totalCount,
  healthSummary,
  children,
}: ProjectShellProps) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <Card className="border-border/30 bg-card/40 shadow-elevation1 ring-1 ring-inset ring-white/[0.04]">
        <CardHeader className="flex flex-col gap-6 border-b border-border/30 pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant="focus" className="gap-1.5 px-2 py-0 text-[10px] uppercase tracking-[0.18em]">
                <Sparkles aria-hidden="true" className="h-3 w-3" />
                Life workspace
              </Badge>
              {typeof totalCount === "number" ? (
                <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                  {totalCount} project{totalCount === 1 ? "" : "s"}
                </span>
              ) : null}
              {healthSummary ? (
                <HealthPips healthSummary={healthSummary} />
              ) : null}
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
              <Link href="/projects/templates" prefetch={false}>
                <span className="text-xs">Templates</span>
              </Link>
            </Button>
            <Button asChild variant="default" size="sm" className="gap-1.5">
              <Link href="/projects/new" prefetch={false}>
                New project
                <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 pt-6">
          <nav
            aria-label="Projects sections"
            className="flex flex-wrap items-center gap-2 rounded-full border border-border/30 bg-background/40 p-1"
          >
            {(
              [
                { key: "overview" as const, href: "/projects", label: "Overview" },
                { key: "templates" as const, href: "/projects/templates", label: "Templates" },
                { key: "settings" as const, href: "/projects/settings", label: "Settings" },
              ]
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
                </Link>
              );
            })}
          </nav>

          <Card className="border-dashed bg-background/40">
            <CardContent className="flex flex-col gap-2 px-5 py-4 text-xs leading-relaxed text-muted-foreground sm:flex-row sm:items-start sm:gap-3">
              <Star aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div className="flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/80">
                  About this workspace
                </p>
                <p>{PROJECTS_PRIVACY_STATEMENT}</p>
                <p className="mt-1.5">
                  A project is any meaningful effort you want to ship — a startup, a study block, a trip, a creative work, a habit change. There are no corporate PM trappings here; the workspace follows your life.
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

/** Visible health pips — closed-set band counts paired with text labels. */
function HealthPips({
  healthSummary,
}: {
  healthSummary: NonNullable<ProjectShellProps["healthSummary"]>;
}) {
  const entries = [
    { key: "healthy", label: PROJECT_HEALTH_LABEL.healthy, count: healthSummary.healthy },
    { key: "needs_attention", label: PROJECT_HEALTH_LABEL.needs_attention, count: healthSummary.needs_attention },
    { key: "at_risk", label: PROJECT_HEALTH_LABEL.at_risk, count: healthSummary.at_risk },
  ];
  return (
    <ul aria-label="Project health pips" className="flex items-center gap-1.5">
      {entries.map((entry) => (
        <li
          key={entry.key}
          className="inline-flex items-center gap-1 rounded-full border border-border/30 bg-background/40 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground"
        >
          <span>{entry.label}</span>
          <span className="tabular-nums text-foreground/80">{entry.count}</span>
        </li>
      ))}
    </ul>
  );
}

function pageTitle(tab: ProjectShellProps["activeTab"]): string {
  switch (tab) {
    case "overview":
      return "What are you building?";
    case "templates":
      return "Pick a starting shape";
    case "settings":
      return "Workspace controls";
  }
}

function pageIntro(tab: ProjectShellProps["activeTab"]): string {
  switch (tab) {
    case "overview":
      return "A project is where your goals, tasks, and notes converge into something you can ship. Pick one to dive in, or draft a new one.";
    case "templates":
      return "Eight starting shapes scaffold the right milestones + tasks so planning doesn't stall on canvas-blank.";
    case "settings":
      return "Tune what shows up in the workspace, the inbox summary, and natural-language triggers.";
  }
}

/** Reach-through so routes can format the active status label without re-importing the constant. */
export function projectStatusLabel(
  status: Project["status"],
): string {
  return PROJECT_STATUS_LABEL[status];
}
