"use client";

import Link from "next/link";
import { ArrowUpRight, FileText } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import type { Note } from "@/lib/knowledge";
import { NOTE_SOURCE_LABEL } from "@/lib/knowledge";
import { formatDate } from "@/lib/utils/date";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * Orovi `<NoteCard>` — a single note tile.
 *
 * Composed for the dashboard's "Recently created" + "Recently
 * viewed" rails and the per-collection grid. Always carries its
 * source-kind label so the user can scan captures at a glance.
 *
 * Note: never colour-alone. The source-kind badge carries an icon
 * + label + colour redundantly for low-vision users.
 */

export interface NoteCardProps {
  note: Note;
  className?: string;
  showCollection?: boolean;
}

export function NoteCard({ note, className, showCollection = true }: NoteCardProps) {
  const preview = note.body.split(/\n+/)[0]?.slice(0, 200) ?? "";
  const updated = formatDate(note.updated_at);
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
            <Badge variant="outline" className="bg-transparent text-[10px]">
              <FileText aria-hidden="true" className="mr-1 h-3 w-3" />
              {NOTE_SOURCE_LABEL[note.format]}
            </Badge>
            {showCollection && note.collection_id ? (
              <Badge variant="secondary" className="text-[10px]">
                Collection
              </Badge>
            ) : null}
          </div>
          <span className="text-xs text-muted-foreground">{updated}</span>
        </div>
        <CardTitle className="line-clamp-2 text-base leading-snug">
          <Link
            href={`/knowledge/${note.id}`}
            className="inline-flex items-baseline gap-1 text-foreground transition-colors motion-safe:duration-200 motion-safe:hover:text-primary"
          >
            <span>{note.title}</span>
            <ArrowUpRight
              aria-hidden="true"
              className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform motion-safe:duration-200 motion-safe:group-hover:-translate-y-0.5"
            />
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
          {preview || <span className="italic">Empty note.</span>}
        </p>
        {note.tags.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {note.tags.slice(0, 4).map((tag) => (
              <Badge
                key={`${note.id}-${tag}`}
                variant="outline"
                className="bg-transparent text-[10px] capitalize"
              >
                #{tag}
              </Badge>
            ))}
            {note.tags.length > 4 ? (
              <Badge variant="outline" className="bg-transparent text-[10px]">
                +{note.tags.length - 4}
              </Badge>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
