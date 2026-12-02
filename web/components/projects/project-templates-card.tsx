"use client";

import Link from "next/link";
import { ArrowRight, Layers, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";
import {
  PROJECT_KIND_LABEL,
  PROJECT_TEMPLATE_DEFAULT_KIND,
  PROJECT_TEMPLATE_LABEL,
  type ProjectTemplateBlueprint,
  type ProjectTemplateKind,
} from "@/lib/projects";

/**
 * ProjectTemplatesCard — gallery cell for one template.
 *
 * Renders the template's title, description, default-kind kicker,
 * resource badges, and an "Apply template" CTA. Hover microaction
 * lifts the card.
 */
export interface ProjectTemplatesCardProps {
  blueprint: ProjectTemplateBlueprint;
  href?: string;
}

export function ProjectTemplatesCard({
  blueprint,
  href,
}: ProjectTemplatesCardProps) {
  const tagKicker = PROJECT_TEMPLATE_LABEL[blueprint.kind];
  const kind = PROJECT_TEMPLATE_DEFAULT_KIND[blueprint.kind];
  const applyHref = href ?? `/projects/new?template=${blueprint.kind}`;

  return (
    <Card className="group relative overflow-hidden border-border/30 bg-card/40 transition motion-safe:hover:-translate-y-0.5 motion-safe:hover:bg-card/60">
      <CardContent className="flex h-full flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <span
            aria-hidden="true"
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border",
              BACKDROP[kind] ?? "border-primary/40 bg-primary/[0.06]",
            )}
          >
            <Layers aria-hidden="true" className={cn("h-4 w-4", FOREGROUND[kind] ?? "text-primary")} />
          </span>
          <Badge variant="focus" className="text-[10px] uppercase tracking-[0.18em]">
            {tagKicker}
          </Badge>
        </div>
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Default kind: {PROJECT_KIND_LABEL[kind]}
          </p>
          <p className="text-sm leading-relaxed text-foreground">{blueprint.description}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="secondary" className="text-[10px] uppercase tracking-[0.18em]">
            <Sparkles aria-hidden="true" className="mr-1 h-3 w-3" />
            {blueprint.milestones.length} milestones
          </Badge>
          <Badge variant="secondary" className="text-[10px] uppercase tracking-[0.18em]">
            {blueprint.tasks.length} starter tasks
          </Badge>
          {blueprint.suggested_resources.length > 0 ? (
            <Badge variant="secondary" className="text-[10px] uppercase tracking-[0.18em]">
              {blueprint.suggested_resources.length} resource{blueprint.suggested_resources.length === 1 ? "" : "s"}
            </Badge>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-1">
          {blueprint.milestones.slice(0, 3).map((m) => (
            <Badge
              key={`${blueprint.kind}-${m.title}`}
              variant="secondary"
              className="text-[10px] uppercase tracking-[0.18em]"
            >
              · {m.title}
            </Badge>
          ))}
          {blueprint.milestones.length > 3 ? (
            <Badge variant="secondary" className="text-[10px] uppercase tracking-[0.18em]">
              +{blueprint.milestones.length - 3} more
            </Badge>
          ) : null}
        </div>
        <Button asChild variant="default" size="sm" className="mt-auto w-fit gap-1.5">
          <Link href={applyHref} prefetch={false}>
            Apply template
            <ArrowRight aria-hidden="true" className="h-3 w-3" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}

const BACKDROP: Record<string, string> = {
  school: "border-primary/40 bg-primary/[0.06]",
  career: "border-primary/30 bg-primary/[0.06]",
  business: "border-primary/40 bg-primary/[0.06]",
  personal_growth: "border-emerald-300/40 bg-emerald-300/[0.06]",
  learning: "border-emerald-300/40 bg-emerald-300/[0.06]",
  health: "border-amber-300/40 bg-amber-300/[0.06]",
  creative: "border-amber-300/40 bg-amber-300/[0.06]",
  trip: "border-emerald-300/40 bg-emerald-300/[0.06]",
  event: "border-amber-300/40 bg-amber-300/[0.06]",
  custom: "border-border/40 bg-background/40",
};

const FOREGROUND: Record<string, string> = {
  school: "text-primary",
  career: "text-primary",
  business: "text-primary",
  personal_growth: "text-emerald-200",
  learning: "text-emerald-200",
  health: "text-amber-200",
  creative: "text-amber-200",
  trip: "text-emerald-200",
  event: "text-amber-200",
  custom: "text-muted-foreground",
};

export type ProjectTemplatesCardKinds = ProjectTemplateKind;
