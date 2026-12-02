"use client";

import { BookOpen, Clock } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { Book } from "@/lib/api/reading";
import { bookProgressPercent, formatBookProgress, formatBookStatus, formatEstimatedTimeRemaining, formatLastOpened, statusBadgeVariant } from "@/lib/utils/reading";

export interface BookCardProps {
  book: Book;
  variant?: "grid" | "list";
}

/**
 * `<BookCard>` — reusable book card for grid and list views.
 *
 * Displays cover, title, author, progress, status, and last-opened info.
 * The card is a Next.js `<Link>` wrapping the content so it is keyboard,
 * screen-reader, and right-click friendly.
 */
export function BookCard({ book, variant = "grid" }: BookCardProps) {
  const progress = bookProgressPercent(book);
  const isGrid = variant === "grid";

  return (
    <Link href={`/reading/${book.id}`} className="group block focus-visible:outline-none">
      <Card
        className="h-full overflow-hidden transition-colors hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        variant="panel"
      >
        <div className={`flex ${isGrid ? "flex-col" : "flex-row gap-4"} h-full`}>
          <div
            className={`relative shrink-0 overflow-hidden bg-muted ${
              isGrid ? "aspect-[2/3] w-full" : "aspect-[2/3] w-24 sm:w-32"
            }`}
          >
            {book.cover_url ? (
              <Image
                src={book.cover_url}
                alt={`Cover of ${book.title}`}
                fill
                className="object-cover"
                sizes={isGrid ? "(max-width: 768px) 50vw, 25vw" : "128px"}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                <BookOpen className="h-12 w-12" aria-hidden="true" />
              </div>
            )}
          </div>

          <CardContent className={`flex flex-1 flex-col ${isGrid ? "p-4" : "py-4 pr-4 pl-0"}`}>
            <div className="mb-2 flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-base font-semibold text-foreground group-hover:text-primary">
                  {book.title}
                </h3>
                <p className="truncate text-sm text-muted-foreground">{book.author}</p>
              </div>
              <Badge variant={statusBadgeVariant[book.status]} className="shrink-0">
                {formatBookStatus(book.status)}
              </Badge>
            </div>

            <div className="mt-auto space-y-3">
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{formatBookProgress(book)}</span>
                  <span className="tabular-nums">{progress}%</span>
                </div>
                <Progress value={progress} aria-label={`${progress}% complete`} />
              </div>

              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Clock aria-hidden="true" className="h-3.5 w-3.5" />
                  {formatLastOpened(book.last_opened_at)}
                </span>
                {book.estimated_time_remaining_minutes ? (
                  <span>{formatEstimatedTimeRemaining(book.estimated_time_remaining_minutes)}</span>
                ) : null}
              </div>
            </div>
          </CardContent>
        </div>
      </Card>
    </Link>
  );
}
