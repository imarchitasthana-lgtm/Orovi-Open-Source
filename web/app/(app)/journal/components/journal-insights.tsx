"use client";

import { BrainCircuit, Lightbulb, Link2, ListTodo, Sparkles } from "lucide-react";
import { useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { SkeletonCard } from "@/components/ui/loading-states";
import type { JournalEntry } from "@/lib/api/journal";

interface JournalInsightsProps {
  entry: JournalEntry;
}

/**
 * `<JournalInsights>` — future-facing knowledge panel.
 *
 * Prepares the UI for AI-derived intelligence without waiting for the
 * backend endpoints. Each section renders a placeholder skeleton so
 * users learn where summaries, related entries, backlinks, and
 * extracted memories will live.
 */
export function JournalInsights({ entry }: JournalInsightsProps) {
  const [open, setOpen] = useState(false);

  const extractionLabel =
    entry.extraction_status === "completed"
      ? "Extraction complete"
      : entry.extraction_status === "failed"
        ? "Extraction failed"
        : entry.extraction_status === "skipped"
          ? "Extraction skipped"
          : "Extracting memories…";

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="sm" title="Insights">
          <Lightbulb className="mr-2 h-4 w-4" aria-hidden="true" />
          Insights
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Insights</SheetTitle>
          <SheetDescription>
            AI-powered intelligence about this entry.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          <Alert title="Coming soon" variant="info">
            Insights are computed by the hub. The backend endpoints that power
            this panel are still in development.
          </Alert>

          <div className="flex items-center gap-2">
            <Badge variant={entry.extraction_status === "completed" ? "success" : "secondary"}>
              {extractionLabel}
            </Badge>
          </div>

          <section aria-labelledby="ai-summary-title">
            <h3
              id="ai-summary-title"
              className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              AI Summary
            </h3>
            <SkeletonCard rows={2} />
            <p className="mt-2 text-xs text-muted-foreground">
              A short, generated summary of this entry will appear here.
            </p>
          </section>

          <section aria-labelledby="related-entries-title">
            <h3
              id="related-entries-title"
              className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground"
            >
              <Link2 className="h-4 w-4" aria-hidden="true" />
              Related Entries
            </h3>
            <SkeletonCard rows={2} />
            <p className="mt-2 text-xs text-muted-foreground">
              Entries with similar themes, people, or topics.
            </p>
          </section>

          <section aria-labelledby="backlinks-title">
            <h3
              id="backlinks-title"
              className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground"
            >
              <BrainCircuit className="h-4 w-4" aria-hidden="true" />
              Backlinks
            </h3>
            <SkeletonCard rows={2} />
            <p className="mt-2 text-xs text-muted-foreground">
              Other entries that reference this one.
            </p>
          </section>

          <section aria-labelledby="memories-title">
            <h3
              id="memories-title"
              className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground"
            >
              <ListTodo className="h-4 w-4" aria-hidden="true" />
              Extracted Memories
            </h3>
            <SkeletonCard rows={2} />
            <p className="mt-2 text-xs text-muted-foreground">
              Facts, preferences, and events the AI extracted from this entry.
            </p>
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}
