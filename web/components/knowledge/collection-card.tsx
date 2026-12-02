"use client";

import Link from "next/link";
import { ArrowUpRight, BookMarked } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import type { Collection, CollectionKind, Note } from "@/lib/knowledge";
import { COLLECTION_KIND_LABEL } from "@/lib/knowledge";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * Orovi `<CollectionCard>` — collection tile.
 *
 * Surfaces the colour dot + kind label + title + description + a
 * live note count chip. Used in the dashboard's collections grid
 * and the "All collections" rail.
 *
 * Note: live note count is computed from the notes stream so the
 * UI never depends on the server's `note_count` field — robustness
 * while the API is in flight.
 */

export interface CollectionCardProps {
  collection: Collection;
  notes: Note[];
  className?: string;
}

const COLOR_DOT: Record<Collection["color"], string> = {
  primary: "bg-primary",
  amber: "bg-amber-500",
  violet: "bg-violet-500",
  rose: "bg-rose-500",
  teal: "bg-teal-500",
};

function kindLabel(
  collection: Collection,
): { label: string; key: CollectionKind | null } {
  if (collection.kind === "personal_growth" && collection.custom_kind_label === null) {
    return { label: COLLECTION_KIND_LABEL[collection.kind], key: collection.kind };
  }
  return {
    label: collection.custom_kind_label ?? COLLECTION_KIND_LABEL[collection.kind],
    key: collection.kind,
  };
}

export function CollectionCard({ collection, notes, className }: CollectionCardProps) {
  const liveCount = notes.filter((n) => n.collection_id === collection.id).length;
  const { label, key } = kindLabel(collection);
  return (
    <Card
      variant="panel"
      className={cn(
        "group motion-safe:transition-all motion-safe:duration-200",
        "hover:border-primary/30 hover:bg-card",
        className,
      )}
    >
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className={cn("h-2.5 w-2.5 shrink-0 rounded-full", COLOR_DOT[collection.color])}
            />
            <Badge variant="outline" className="bg-transparent text-[10px] capitalize">
              <BookMarked aria-hidden="true" className="mr-1 h-3 w-3" />
              {label}
            </Badge>
            {collection.is_system ? (
              <Badge variant="secondary" className="text-[10px]">
                System
              </Badge>
            ) : null}
          </div>
          <Badge variant="outline" className="bg-transparent text-[10px]">
            {liveCount} {liveCount === 1 ? "note" : "notes"}
          </Badge>
        </div>
        <CardTitle className="text-base leading-snug">
          <Link
            href={`/knowledge/collections/${collection.id}`}
            className="inline-flex items-baseline gap-1 text-foreground transition-colors motion-safe:duration-200 motion-safe:hover:text-primary"
          >
            <span>{collection.title}</span>
            <ArrowUpRight
              aria-hidden="true"
              className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform motion-safe:duration-200 motion-safe:group-hover:-translate-y-0.5"
            />
          </Link>
        </CardTitle>
        {key ? <span className="sr-only">{`Collection kind: ${COLLECTION_KIND_LABEL[key]}`}</span> : null}
      </CardHeader>
      <CardContent>
        {collection.description ? (
          <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
            {collection.description}
          </p>
        ) : (
          <p className="italic text-sm text-muted-foreground">
            No description yet.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
