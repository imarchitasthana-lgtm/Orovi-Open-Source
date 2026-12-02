"use client";

import Link from "next/link";
import { ArrowRight, FolderOpen, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, type EmptyStateProps } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils/cn";
import type { ProjectEmptyState } from "@/lib/projects";

/**
 * ProjectEmpty — empty state wrapper for /projects routes.
 *
 * Three variants map to the EmptyState primitive; only the icon +
 * tone change. Mirror of the analytics + inbox patterns (text +
 * color pairing, never color-alone).
 */
export interface ProjectEmptyProps {
  empty: ProjectEmptyState;
}

export function ProjectEmpty({ empty }: ProjectEmptyProps) {
  const variantSpec = variantTone(empty.variant);

  const props: EmptyStateProps = {
    title: empty.headline,
    description: empty.body,
    action: (
      <Button asChild variant="default">
        <Link href={empty.primary_cta.href}>{empty.primary_cta.label}</Link>
      </Button>
    ),
    secondary: empty.secondary_cta ? (
      <Button asChild variant="outline">
        <Link href={empty.secondary_cta.href}>{empty.secondary_cta.label}</Link>
      </Button>
    ) : undefined,
    className: cn("border-border/30 bg-card/30", variantSpec.frameClass),
  };

  const footer = (
    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
      <Badge variant={variantSpec.badge} className="text-[10px] uppercase tracking-[0.18em]">
        {empty.projects_total} project{empty.projects_total === 1 ? "" : "s"}
      </Badge>
      <span className="text-[11px] text-muted-foreground">{variantSpec.helper}</span>
    </div>
  );

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-0 mx-auto h-40 max-w-2xl bg-[radial-gradient(circle_at_center,hsl(var(--primary)/0.16),transparent_70%)] blur-2xl"
      />
      <div className="relative z-10">
        <IconHero variant={variantSpec.iconVariant} />
        <EmptyState {...props} />
        {footer}
      </div>
      <div className="mt-4 flex justify-center text-xs text-muted-foreground">
        <Link
          href="/inbox"
          className="inline-flex items-center gap-1 hover:text-foreground"
          prefetch={false}
        >
          Or ask the assistant
          <ArrowRight aria-hidden="true" className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}

function IconHero({ variant }: { variant: "folder" | "plus" }) {
  const Icon = variant === "folder" ? FolderOpen : Plus;
  return (
    <div className="mb-4 flex justify-center">
      <span className="inline-flex h-16 w-16 items-center justify-center rounded-full border border-border/30 bg-primary/10 text-primary">
        <Icon aria-hidden="true" className="h-7 w-7" />
      </span>
    </div>
  );
}

interface VariantSpec {
  badge: "secondary" | "focus" | "default";
  iconVariant: "folder" | "plus";
  titleClass: string;
  frameClass: string;
  helper: string;
}

function variantTone(variant: ProjectEmptyState["variant"]): VariantSpec {
  switch (variant) {
    case "no_project":
      return {
        badge: "focus",
        iconVariant: "plus",
        titleClass: "text-primary",
        frameClass: "border-primary/30",
        helper: "Describe any meaningful effort in one sentence — Orovi shapes the rest.",
      };
    case "first_project":
      return {
        badge: "default",
        iconVariant: "folder",
        titleClass: "text-foreground",
        frameClass: "border-border/30",
        helper: "A first deliverable is the fastest move out of planning.",
      };
    case "multi_project":
      return {
        badge: "secondary",
        iconVariant: "folder",
        titleClass: "text-foreground",
        frameClass: "border-border/30",
        helper: "Workspace is taking shape — pick a project to dive in.",
      };
  }
}
