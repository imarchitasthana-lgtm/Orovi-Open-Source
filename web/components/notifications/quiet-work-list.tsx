import {
  Calendar,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Wand2,
  type LucideIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

import type { QuietWork, QuietWorkEntry, QuietWorkKind } from "@/lib/notifications";

/**
 * QuietWorkList — the "Today's silent work" footer on the inbox.
 *
 * Server-renderable. Pairs text + colour on every cue. The toggle
 * for "Reveal full activity" is a no-op client island (the listing
 * stays static — we'd link to a richer audit page when the hub
 * endpoint ships).
 */

const KIND_TONE: Record<QuietWorkKind, string> = {
  silent_review_prepared: "bg-secondary text-secondary-foreground border-border",
  conflict_detected: "bg-warning/15 text-warning border-warning/30",
  priority_updated: "bg-primary/15 text-primary border-primary/30",
  weekly_review_drafted: "bg-accent/15 text-accent border-accent/30",
  connection_discovered: "bg-accent/15 text-accent border-accent/30",
  memory_consolidated: "bg-secondary text-secondary-foreground border-border",
};

const KIND_LABEL: Record<QuietWorkKind, string> = {
  silent_review_prepared: "Silent review drafted",
  conflict_detected: "Conflict resolved",
  priority_updated: "Priority updated",
  weekly_review_drafted: "Weekly review drafted",
  connection_discovered: "Connection discovered",
  memory_consolidated: "Memory consolidated",
};

const KIND_ICON: Record<QuietWorkKind, LucideIcon> = {
  silent_review_prepared: Calendar,
  conflict_detected: Calendar,
  priority_updated: Calendar,
  weekly_review_drafted: Wand2,
  connection_discovered: Wand2,
  memory_consolidated: RefreshCw,
};

export function QuietWorkList({
  quietWork,
  defaultCollapsed = true,
  className,
}: {
  quietWork: QuietWork;
  defaultCollapsed?: boolean;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-xl border border-dashed border-border bg-card/40 p-4 text-sm text-foreground/90",
        className,
      )}
      aria-label="Quiet intelligence"
    >
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Quiet intelligence</p>
          <p className="mt-1 font-medium">{quietWork.headline}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {quietWork.count} action{quietWork.count === 1 ? "" : "s"} · never badges the bell
          </p>
        </div>
      </header>

      {defaultCollapsed ? (
        <>
          <ul className="mt-3 space-y-2">
            {quietWork.entries.slice(0, 2).map((entry) => (
              <QuietWorkEntryRow key={`${entry.kind}-${entry.occurred_at.toISOString()}`} entry={entry} />
            ))}
          </ul>
          {quietWork.entries.length > 2 ? (
            <p className="mt-2 text-xs text-muted-foreground">
              {quietWork.entries.length - 2} more — open inbox settings to audit.
            </p>
          ) : null}
        </>
      ) : (
        <ul className="mt-3 space-y-2">
          {quietWork.entries.map((entry) => (
            <QuietWorkEntryRow key={`${entry.kind}-${entry.occurred_at.toISOString()}`} entry={entry} />
          ))}
        </ul>
      )}

      <p className="mt-3 text-xs italic text-muted-foreground">
        Quiet work is logged transparently. Orovi never hides activity from you.
      </p>
    </section>
  );
}

function QuietWorkEntryRow({ entry }: { entry: QuietWorkEntry }) {
  const Icon = KIND_ICON[entry.kind];
  return (
    <li className="flex items-start gap-2">
      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-secondary text-secondary-foreground">
        <Icon className="h-3.5 w-3.5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="outline" className={cn("text-[10px]", KIND_TONE[entry.kind])}>
            {KIND_LABEL[entry.kind]}
          </Badge>
          <span aria-hidden>·</span>
          <span>{formatRelative(entry.occurred_at)}</span>
        </div>
        <p className="mt-0.5 text-sm text-foreground/90">{entry.summary}</p>
      </div>
    </li>
  );
}

// Quiet-work expand toggle — minimal client island for visual hint.
export function QuietWorkToggleClient({
  compactHint,
  expandedHint,
}: {
  compactHint: string;
  expandedHint: string;
}) {
  // No real state — exported so other client islands can opt into a richer view later.
  return (
    <Button variant="ghost" size="sm" aria-label="Toggle audit log">
      <ChevronDown className="h-3.5 w-3.5 motion-safe:group-data-[expanded=true]:hidden" aria-hidden />
      <ChevronUp className="h-3.5 w-3.5 hidden motion-safe:group-data-[expanded=true]:block" aria-hidden />
      <span data-expanded="false">{compactHint}</span>
      <span data-expanded="true" hidden>
        {expandedHint}
      </span>
    </Button>
  );
}

function formatRelative(date: Date): string {
  const deltaMs = Date.now() - date.getTime();
  if (Number.isNaN(deltaMs) || deltaMs < 0) return "just now";
  const deltaHours = Math.round(deltaMs / (60 * 60 * 1000));
  if (deltaHours <= 0) return "recently";
  if (deltaHours < 24) return `${deltaHours} h ago`;
  const deltaDays = Math.round(deltaMs / (24 * 60 * 60 * 1000));
  if (deltaDays < 7) return `${deltaDays} d ago`;
  return `${Math.round(deltaDays / 7)} w ago`;
}
