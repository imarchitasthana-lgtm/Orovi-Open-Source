"use client";

import Link from "next/link";
import { ArrowUpRight, Eye, Trash2 } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import type { JournalMemory } from "@/lib/journal";
import { MEMORY_CATEGORY_LABEL } from "@/lib/journal";
import { formatDate } from "@/lib/utils/date";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * Orovi `<MemoryReviewCard>` — surfaces a single `JournalMemory`
 * with the controls the design spec demands the user always has:
 *
 *   - Source entry link (open the entry Orovi read).
 *   - "Why it matters" copy (the body).
 *   - Confidence badge + category chip.
 *   - Delete control (visible affordance, not silent).
 *
 * Privacy is visible because the spec requires the user to always
 * know what Orovi remembers about them.
 */

export interface MemoryReviewCardProps {
  memory: JournalMemory;
  className?: string;
  onDelete?: (id: string) => void;
}

export function MemoryReviewCard({
  memory,
  className,
  onDelete,
}: MemoryReviewCardProps) {
  const confidence = Math.round(memory.confidence * 100);
  return (
    <Card
      variant="panel"
      className={cn(
        "transition-all duration-200 ease-out hover:border-primary/30",
        className,
      )}
    >
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-2">
            <Badge variant="outline" className="self-start bg-transparent text-[10px] capitalize">
              {MEMORY_CATEGORY_LABEL[memory.category]}
            </Badge>
            <CardTitle className="text-base">{memory.title}</CardTitle>
          </div>
          <Badge variant="secondary" className="shrink-0">
            {confidence}% confidence
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-sm leading-relaxed text-foreground">{memory.body}</p>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <span>Verified</span>
            <span aria-hidden="true">·</span>
            <span>{formatDate(memory.verified_at)}</span>
            <span aria-hidden="true">·</span>
            <Link
              href={`/journal/${memory.source_entry_id}`}
              className="inline-flex items-center gap-1 text-foreground transition-colors motion-safe:hover:text-primary"
            >
              <Eye aria-hidden="true" className="h-3 w-3" />
              Source entry
              <ArrowUpRight aria-hidden="true" className="h-3 w-3" />
            </Link>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDelete?.(memory.id)}
            className="text-muted-foreground hover:text-destructive"
            aria-label={`Delete memory: ${memory.title}`}
          >
            <Trash2 aria-hidden="true" className="mr-1 h-3.5 w-3.5" />
            Delete
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
