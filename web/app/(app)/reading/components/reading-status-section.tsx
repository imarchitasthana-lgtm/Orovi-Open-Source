"use client";

import { BookCheck, BookOpen, BookPlus, Clock } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import type { Book, BookStatus } from "@/lib/api/reading";
import { cn } from "@/lib/utils/cn";
import { formatBookStatus, isRecentlyOpened } from "@/lib/utils/reading";

export interface ReadingStatusSectionProps {
  books: Book[];
  activeStatus: BookStatus | "all" | "recently_opened";
  onStatusChange: (status: BookStatus | "all" | "recently_opened") => void;
}

interface StatusMetric {
  status: BookStatus | "all" | "recently_opened";
  label: string;
  icon: typeof BookOpen;
  count: number;
}

/**
 * `<ReadingStatusSection>` — dashboard-style status cards.
 *
 * Displays counts for each reading status and lets the user filter the
 * library by tapping a card. Active card receives visual emphasis.
 */
export function ReadingStatusSection({
  books,
  activeStatus,
  onStatusChange,
}: ReadingStatusSectionProps) {
  const metrics: StatusMetric[] = [
    {
      status: "all",
      label: "All books",
      icon: BookOpen,
      count: books.length,
    },
    {
      status: "currently_reading",
      label: formatBookStatus("currently_reading"),
      icon: BookOpen,
      count: books.filter((b) => b.status === "currently_reading").length,
    },
    {
      status: "want_to_read",
      label: formatBookStatus("want_to_read"),
      icon: BookPlus,
      count: books.filter((b) => b.status === "want_to_read").length,
    },
    {
      status: "finished",
      label: formatBookStatus("finished"),
      icon: BookCheck,
      count: books.filter((b) => b.status === "finished").length,
    },
    {
      status: "recently_opened",
      label: "Recently opened",
      icon: Clock,
      count: books.filter((b) => isRecentlyOpened(b)).length,
    },
  ];

  return (
    <div
      className="grid grid-cols-2 gap-3 md:grid-cols-5"
      role="radiogroup"
      aria-label="Filter by status"
    >
      {metrics.map((metric) => {
        const Icon = metric.icon;
        const isActive = activeStatus === metric.status;
        return (
          <button
            key={metric.status}
            type="button"
            role="radio"
            aria-checked={isActive}
            onClick={() => onStatusChange(metric.status)}
            className={cn(
              "text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              isActive && "ring-2 ring-ring ring-offset-2 ring-offset-background",
            )}
          >
            <Card
              className={cn(
                "h-full border transition-colors",
                isActive
                  ? "border-primary bg-primary/5"
                  : "border-border bg-card hover:border-primary/50",
              )}
            >
              <CardContent className="flex items-center gap-3 p-4">
                <div
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
                    isActive ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground",
                  )}
                >
                  <Icon aria-hidden="true" className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-2xl font-bold leading-none text-foreground">{metric.count}</p>
                  <p className="truncate text-sm text-muted-foreground">{metric.label}</p>
                </div>
              </CardContent>
            </Card>
          </button>
        );
      })}
    </div>
  );
}
