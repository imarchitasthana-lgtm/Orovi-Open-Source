import { Pencil, User } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

import {
  COMMUNICATION_STYLE_DESCRIPTION,
  COMMUNICATION_STYLE_LABEL,
  PLANNING_STYLE_DESCRIPTION,
  PLANNING_STYLE_LABEL,
  type Personality,
} from "@/lib/memory";

/**
 * Personality card — read-only display of communication + planning
 * style preferences. The `/memory/personality` route mounts the
 * editable variant; this card lives on the home dashboard so the
 * user always sees how Orovi will sound.
 */
export function PersonalityCard({
  personality,
  className,
  onEditHref = "/memory/personality",
}: {
  personality: Personality;
  className?: string;
  onEditHref?: string;
}) {
  return (
    <article
      className={cn(
        "rounded-xl border border-border bg-card p-5 shadow-sm",
        className,
      )}
      aria-label="Personality"
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-primary"
          >
            <User className="h-4 w-4" />
          </span>
          <div>
            <h3 className="font-medium leading-tight text-foreground">How Orovi sounds</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Updated {formatRelative(personality.updated_at)}
            </p>
          </div>
        </div>
        <Button asChild variant="ghost" size="sm">
          <a href={onEditHref} aria-label="Edit personality">
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </a>
        </Button>
      </header>

      <div className="mt-4 grid gap-4">
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Communication</p>
          <p className="mt-1 font-medium text-foreground">
            {COMMUNICATION_STYLE_LABEL[personality.communication_style]}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {COMMUNICATION_STYLE_DESCRIPTION[personality.communication_style]}
          </p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Planning</p>
          <p className="mt-1 font-medium text-foreground">{PLANNING_STYLE_LABEL[personality.planning_style]}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {PLANNING_STYLE_DESCRIPTION[personality.planning_style]}
          </p>
        </div>
      </div>
    </article>
  );
}

function formatRelative(iso: string): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "—";
  const deltaDays = Math.round((Date.now() - t) / (24 * 60 * 60 * 1000));
  if (deltaDays <= 0) return "today";
  if (deltaDays === 1) return "yesterday";
  if (deltaDays < 7) return `${deltaDays} days ago`;
  return `${Math.round(deltaDays / 7)} weeks ago`;
}
