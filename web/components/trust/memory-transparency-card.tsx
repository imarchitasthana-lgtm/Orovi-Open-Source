import Card from "./_card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { MemoryRow } from "./memory-row";

import type { MemoryHomeView, MemoryRecord } from "@/lib/trust/types";

import { cn } from "@/lib/utils/cn";
import { timeAgo } from "@/lib/trust/constants";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Memory transparency card — every saved memory listed, with
 * calm explanations of why it was saved and where it lives. The
 * summary row surfaces `total_count`, `visible_count`, and the
 * earliest retention horizon so the user can see at a glance
 * that nothing is hiding.
 */
export function MemoryTransparencyCard({
  view,
  now,
  onEdit,
  onDelete,
  onPrune,
  className,
}: {
  view: MemoryHomeView;
  now: Date;
  onEdit?(memory: MemoryRecord): void;
  onDelete?(memory: MemoryRecord): void;
  onPrune?(): void;
  className?: string;
}) {
  const retentionLabel = view.retention_until_iso
    ? formatRetention(view.retention_until_iso, now)
    : "no horizon set";
  return (
    <Card className={cn("p-5", className)}>
      <Card.Header className="p-0 flex-row items-center justify-between">
        <Badge variant="default" className="px-3 py-1">
          Memory transparency
        </Badge>
        <span className="text-xs text-muted-foreground">
          {view.total_count} total ·{" "}
          {view.visible_count === view.total_count
            ? "all visible"
            : `${view.visible_count} visible`}
        </span>
      </Card.Header>
      <Card.Content className="mt-4 grid gap-3 p-0 text-sm">
        <SummaryRow
          total={view.total_count}
          visible={view.visible_count}
          prune={view.prune_count}
          retention={retentionLabel}
          onPrune={onPrune}
        />
        <div className="grid gap-3">
          {view.memories.map((m) => (
            <MemoryRow
              key={m.id}
              memory={m}
              now={now}
              onEdit={onEdit ? () => onEdit(m) : undefined}
              onDelete={onDelete ? () => onDelete(m) : undefined}
            />
          ))}
        </div>
        {view.total_count > view.visible_count ? (
          <p className="text-xs text-muted-foreground">
            {view.total_count - view.visible_count} older memories are
            below the visibility cap. Use Settings to widen or narrow
            this view.
          </p>
        ) : null}
      </Card.Content>
    </Card>
  );
}

function SummaryRow({
  total,
  visible,
  prune,
  retention,
  onPrune,
}: {
  total: number;
  visible: number;
  prune: number;
  retention: string;
  onPrune?(): void;
}) {
  void timeAgo;
  void MS_PER_DAY;
  return (
    <div className="grid gap-1 rounded-lg border border-border bg-card/30 p-3 sm:grid-cols-3">
      <div>
        <p className="text-xs text-muted-foreground">Total memories</p>
        <p className="text-base font-semibold text-foreground tabular-nums">
          {total}
        </p>
      </div>
      <div>
        <p className="text-xs text-muted-foreground">Stale entries</p>
        <p className="text-base font-semibold text-foreground tabular-nums">
          {prune}
        </p>
      </div>
      <div>
        <p className="text-xs text-muted-foreground">Earliest retirement</p>
        <p className="text-base font-semibold text-foreground">{retention}</p>
      </div>
      {onPrune ? (
        <div className="sm:col-span-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 px-3 text-muted-foreground hover:text-foreground"
            onClick={onPrune}
          >
            Prune {prune} stale entr{prune === 1 ? "y" : "ies"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function formatRetention(iso: string, now: Date): string {
  const delta = Date.parse(iso) - now.getTime();
  if (Number.isNaN(delta)) return "soon";
  if (delta < 0) return "past";
  const days = Math.max(1, Math.round(delta / MS_PER_DAY));
  if (days < 7) return `in ${days}d`;
  if (days < 30) return `in ${Math.round(days / 7)}w`;
  if (days < 365) return `in ${Math.round(days / 30)}mo`;
  return `in ${Math.round(days / 365)}y`;
}
