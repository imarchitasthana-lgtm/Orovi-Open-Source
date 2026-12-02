import Card from "./_card";
import { Badge } from "@/components/ui/badge";

import { StorageRow } from "./storage-row";

import type { StorageRecord } from "@/lib/trust/types";

import { cn } from "@/lib/utils/cn";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Data overview card — a calm list of every data category with
 * where it lives, how big it is, when it was last updated, and
 * whether it's encrypted. The renderer intentionally never shows
 * raw bytes.
 */
export function DataOverviewCard({
  records,
  now,
  className,
}: {
  records: StorageRecord[];
  now: Date;
  className?: string;
}) {
  return (
    <Card className={cn("p-5", className)}>
      <Card.Header className="p-0 flex-row items-center justify-between">
        <Badge variant="default" className="px-3 py-1">
          Data ownership
        </Badge>
        <span className="text-xs text-muted-foreground">
          {records.length} categories · refreshed{" "}
          {formatTime(now)}
        </span>
      </Card.Header>
      <Card.Content className="mt-4 grid gap-3 p-0">
        {records.map((record) => (
          <StorageRow
            key={record.category}
            record={record}
            now={now}
          />
        ))}
      </Card.Content>
    </Card>
  );
}

function formatTime(now: Date): string {
  return `${now.getUTCHours().toString().padStart(2, "0")}:${now
    .getUTCMinutes()
    .toString()
    .padStart(2, "0")}`;
}

function formatRelative(iso: string, now: Date): string {
  const delta = now.getTime() - Date.parse(iso);
  if (Number.isNaN(delta) || delta < 0) return "today";
  if (delta < MS_PER_DAY) return "today";
  return `${Math.round(delta / MS_PER_DAY)}d ago`;
}
