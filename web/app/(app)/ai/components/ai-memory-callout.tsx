"use client";

import Link from "next/link";
import { Brain } from "lucide-react";

import { Card } from "@/components/ui/card";
import type { AiMemoryLine } from "@/lib/ai/home-suggestions";
import { cn } from "@/lib/utils/cn";

/**
 * `<AiMemoryCallout>` — single calm line describing one thing
 * Orovi remembers about the user.
 *
 * The source chip ("based on your tasks this week") is the
 * honesty guard. The card always trusts the derivation: if the
 * derivation returned `text === null`, the card does not render.
 */
export interface AiMemoryCalloutProps {
  memory: AiMemoryLine | null;
  className?: string;
}

const SOURCE_LABEL: Record<AiMemoryLine["source"], string> = {
  tasks: "Based on this week’s priorities",
  journal: "Based on your journal rhythm",
  reading: "Based on your reading",
  conversations: "Based on recent conversations",
  general: "First sessions —learning you",
};

export function AiMemoryCallout({ memory, className }: AiMemoryCalloutProps) {
  if (!memory) return null;
  return (
    <Card
      data-testid="ai-memory-callout"
      className={cn(
        "relative overflow-hidden border-border/40 bg-card/60 p-5 surface-premium",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-24 bg-atmosphere-violet opacity-50"
      />
      <div className="relative z-10 flex items-start gap-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-muted">
          <Brain aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
        </span>
        <div className="min-w-0 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
            Memory
          </p>
          <p
            data-testid="ai-memory-text"
            className="text-sm leading-relaxed text-foreground"
          >
            {memory.text}
          </p>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
            <span
              data-testid="ai-memory-source"
              className="rounded-full bg-muted px-2 py-0.5 font-medium uppercase tracking-[0.18em]"
            >
              {SOURCE_LABEL[memory.source]}
            </span>
            <Link
              href="/settings/trust"
              className="underline-offset-4 hover:underline"
            >
              Why this?
            </Link>
          </div>
        </div>
      </div>
    </Card>
  );
}
