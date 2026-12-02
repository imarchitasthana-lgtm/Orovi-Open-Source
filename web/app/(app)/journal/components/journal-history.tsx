"use client";

import { Clock, History } from "lucide-react";
import { useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { JournalEntry } from "@/lib/api/journal";
import { formatDate, formatTime } from "@/lib/utils/date";

interface JournalHistoryProps {
  entry: JournalEntry;
}

/**
 * `<JournalHistory>` — revision history browser (UI only).
 *
 * The backend currently exposes only the current `revision_id` on the
 * entry. A full revision timeline requires a new endpoint. This
 * component renders the current revision as a single-item timeline
 * and documents the future need for `GET /api/v1/journal/{id}/revisions`.
 */
export function JournalHistory({ entry }: JournalHistoryProps) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="sm" title="Revision history">
          <History className="mr-2 h-4 w-4" aria-hidden="true" />
          History
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Revision history</SheetTitle>
          <SheetDescription>
            Current revision for {formatDate(entry.entry_date)}.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-4">
          <Alert title="Limited history available" variant="warning">
            The hub currently returns only the current revision. Full history
            browsing needs a backend endpoint:
            <code className="mt-1 block rounded bg-muted px-2 py-1 text-xs text-foreground">
              {`GET /api/v1/journal/${entry.id}/revisions`}
            </code>
          </Alert>

          <ol className="relative space-y-6 border-l border-border pl-4">
            <li className="relative">
              <span className="absolute -left-[21px] top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary ring-4 ring-background" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">
                  Current revision
                </p>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  <span>
                    {entry.updated_at
                      ? `${formatDate(entry.updated_at)} at ${formatTime(entry.updated_at)}`
                      : "Revision " + entry.revision_id}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Revision {entry.revision_id}
                </p>
              </div>
            </li>
          </ol>
        </div>
      </SheetContent>
    </Sheet>
  );
}
