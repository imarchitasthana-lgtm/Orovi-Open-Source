import { Pencil, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import {
  MEMORY_PII_SENSITIVITY_LABEL,
  STORAGE_LOCATION_LABEL,
} from "@/lib/trust/constants";
import type { MemoryRecord } from "@/lib/trust/types";

import { cn } from "@/lib/utils/cn";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * One memory row — every saved memory is treated as something
 * the user can see, edit, or delete. PII sensitivity drives the
 * warning chip. The `why_saved` sentence is the most important
 * line on the row.
 */
export function MemoryRow({
  memory,
  now,
  onEdit,
  onDelete,
  className,
}: {
  memory: MemoryRecord;
  now: Date;
  onEdit?(): void;
  onDelete?(): void;
  className?: string;
}) {
  const tone = sensitivityTone(memory.pii_sensitivity);
  return (
    <article
      className={cn(
        "grid gap-3 rounded-xl border border-border bg-card/40 p-4",
        className,
      )}
      aria-label={`Memory: ${memory.content}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="text-sm leading-snug text-foreground">{memory.content}</p>
        <Badge variant={tone} className="px-2 py-0.5">
          {MEMORY_PII_SENSITIVITY_LABEL[memory.pii_sensitivity]}
        </Badge>
      </div>
      <p className="text-xs text-muted-foreground">
        <span className="text-foreground">{memory.why_saved}</span>{" "}
        · Source: {memory.source_pillar}
      </p>
      <p className="text-[11px] text-muted-foreground">
        Saved {formatRelative(memory.created_at_iso, now)} ·{" "}
        {memory.edit_count === 0
          ? "never edited"
          : `edited ${memory.edit_count} time${memory.edit_count === 1 ? "" : "s"}`}{" "}
        · {memory.status === "edited" ? "edited" : memory.status} ·{" "}
        retires {formatRelative(memory.retention_until_iso ?? now.toISOString(), now)}
      </p>
      {memory.related_to.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
            Related to
          </span>
          {memory.related_to.map((tag) => (
            <Badge
              key={tag}
              variant="outline"
              className="px-2 py-0.5 text-[10px]"
            >
              {tag}
            </Badge>
          ))}
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        {onEdit ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 px-3 text-muted-foreground hover:text-foreground"
            onClick={onEdit}
            aria-label={`Edit memory: ${memory.content}`}
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
        ) : null}
        {onDelete ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 px-3 text-destructive hover:text-destructive"
            onClick={onDelete}
            aria-label={`Delete memory: ${memory.content}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
        ) : null}
        <span className="ml-auto text-[11px] text-muted-foreground">
          Storage: {STORAGE_LOCATION_LABEL.local_on_device}
        </span>
      </div>
    </article>
  );
}

function sensitivityTone(
  s: MemoryRecord["pii_sensitivity"],
): "default" | "secondary" | "warning" | "destructive" {
  switch (s) {
    case "low":
      return "default";
    case "medium":
      return "warning";
    case "high":
      return "destructive";
    default: {
      const _e: never = s;
      return _e;
    }
  }
}

function formatRelative(iso: string, now: Date): string {
  const delta = now.getTime() - Date.parse(iso);
  if (Number.isNaN(delta)) return "soon";
  if (delta < 0) return "soon";
  if (delta < MS_PER_DAY) return "today";
  const days = Math.round(delta / MS_PER_DAY);
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.round(days / 7)}w ago`;
  if (days < 365) return `${Math.round(days / 30)}mo ago`;
  return `${Math.round(days / 365)}y`;
}
