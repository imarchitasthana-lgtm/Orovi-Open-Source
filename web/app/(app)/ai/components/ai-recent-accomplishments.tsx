"use client";

import Link from "next/link";
import { CheckCircle2, Plus } from "lucide-react";

import { Card } from "@/components/ui/card";
import type { AiAccomplishmentRow } from "@/lib/ai/home-suggestions";
import { cn } from "@/lib/utils/cn";

export interface AiRecentAccomplishmentsProps {
  rows: AiAccomplishmentRow[];
  className?: string;
}

export function AiRecentAccomplishments({
  rows,
  className,
}: AiRecentAccomplishmentsProps) {
  if (rows.length === 0) return null;
  return (
    <Card
      data-testid="ai-recent-accomplishments"
      aria-label="Recent accomplishments"
      className={cn("border-border/40 bg-card/60 p-6 surface-premium", className)}
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
        Recent accomplishments
      </p>
      <h2 className="mt-2 text-balance text-lg font-semibold leading-tight text-foreground">
        What you finished this week
      </h2>
      <ul className="mt-3 space-y-2">
        {rows.map((row) => (
          <li
            key={row.id}
            className="flex items-center gap-3 rounded-xl border border-border/40 bg-card/60 px-3 py-2 text-sm"
          >
            <CheckCircle2
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-primary"
            />
            <span className="flex-1 truncate text-foreground">{row.title}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center gap-2 text-xs">
        <Link
          href="/tasks"
          className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          See history
        </Link>
        <span aria-hidden="true" className="text-muted-foreground/40">
          ·
        </span>
        <Link
          href="/tasks?new=1"
          className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
        >
          <Plus aria-hidden="true" className="h-3 w-3" />
          Add another
        </Link>
      </div>
    </Card>
  );
}
