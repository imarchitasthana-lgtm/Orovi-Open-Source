import { ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";

import {
  DATA_CATEGORY_LABEL,
  STORAGE_LOCATION_LABEL,
  STORAGE_LOCATION_ONE_LINE,
} from "@/lib/trust/constants";

import type { StorageRecord } from "@/lib/trust/types";

import { cn } from "@/lib/utils/cn";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Single storage row used inside `DataOverviewCard`. Each row
 * calmly states where the category lives, whether it's encrypted,
 * how big it is (in words, never raw bytes), and when it was last
 * updated.
 */
export function StorageRow({
  record,
  now,
  className,
}: {
  record: StorageRecord;
  now: Date;
  className?: string;
}) {
  const lastUpdated = formatRelative(record.last_updated_iso, now);
  const retention = record.retained_until_iso
    ? `kept until ${formatRelative(record.retained_until_iso, now)}`
    : "kept until you remove it";
  return (
    <div
      className={cn(
        "grid gap-2 rounded-lg border border-border bg-card/40 p-4 text-sm",
        className,
      )}
      aria-label={`${DATA_CATEGORY_LABEL[record.category]} data summary`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium leading-snug text-foreground">
          {DATA_CATEGORY_LABEL[record.category]}
        </p>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {record.encrypted ? (
            <span className="inline-flex items-center gap-1 text-success">
              <ShieldCheck className="h-3.5 w-3.5" />
              Encrypted
            </span>
          ) : (
            <span className="rounded-full bg-warning/15 px-2 py-0.5 text-warning">
              Transcript only
            </span>
          )}
          <Badge variant="outline" className="px-2 py-0.5">
            {record.size_label}
          </Badge>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        {STORAGE_LOCATION_ONE_LINE[record.storage_location]} ·{" "}
        {STORAGE_LOCATION_LABEL[record.storage_location]}
      </p>
      <p className="text-xs text-muted-foreground">
        {record.count} item{record.count === 1 ? "" : "s"} · updated{" "}
        {lastUpdated} · {retention}
      </p>
    </div>
  );
}

function formatRelative(iso: string, now: Date): string {
  const delta = now.getTime() - Date.parse(iso);
  if (Number.isNaN(delta) || delta < 0) return "just now";
  if (delta < MS_PER_DAY) return "today";
  const days = Math.round(delta / MS_PER_DAY);
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.round(days / 7)}w ago`;
  if (days < 365) return `${Math.round(days / 30)}mo ago`;
  return `${Math.round(days / 365)}y ago`;
}
