"use client";

import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { SkeletonList } from "@/components/ui/loading-states";
import { useJournalCalendar } from "@/hooks/use-journal";
import { cn } from "@/lib/utils/cn";

const DAYS = ["S", "M", "T", "W", "T", "F", "S"];

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number): number {
  return new Date(year, month - 1, 1).getDay();
}

export interface JournalCalendarProps {
  activeEntryId?: string;
  variant?: "default" | "large";
  showToday?: boolean;
  className?: string;
}

export function JournalCalendar({
  activeEntryId,
  variant = "default",
  showToday = false,
  className,
}: JournalCalendarProps) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);
  const { data: calendar, isLoading } = useJournalCalendar(year, month);

  const daysInMonth = useMemo(() => getDaysInMonth(year, month), [year, month]);
  const firstDay = useMemo(() => getFirstDayOfMonth(year, month), [year, month]);
  const entriesByDate = useMemo(() => {
    const map = new Map<string, string>();
    calendar?.days.forEach((day) => {
      map.set(day.date, day.entry_id);
    });
    return map;
  }, [calendar]);

  const navigateMonth = (delta: number) => {
    const next = new Date(year, month - 1 + delta, 1);
    setYear(next.getFullYear());
    setMonth(next.getMonth() + 1);
  };

  const isLarge = variant === "large";

  const goToToday = () => {
    const now = new Date();
    setYear(now.getFullYear());
    setMonth(now.getMonth() + 1);
  };

  if (isLoading) {
    return (
      <div className={cn("px-3 py-2", className)}>
        <SkeletonList rows={3} />
      </div>
    );
  }

  return (
    <div className={cn("px-3 py-2", className)}>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-semibold text-foreground">
          <CalendarIcon aria-hidden="true" className={cn(isLarge ? "h-5 w-5" : "h-4 w-4")} />
          Calendar
        </h3>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size={isLarge ? "sm" : "icon"}
            onClick={() => navigateMonth(-1)}
            iconLabel="Previous month"
          >
            <ChevronLeft className={cn(isLarge ? "h-5 w-5" : "h-4 w-4")} />
            {isLarge ? <span className="sr-only md:not-sr-only md:ml-1">Previous</span> : null}
          </Button>
          <span
            className={cn(
              "min-w-[80px] text-center text-foreground",
              isLarge ? "text-base" : "text-sm",
            )}
          >
            {new Date(year, month - 1).toLocaleString("default", { month: "short", year: "numeric" })}
          </span>
          <Button
            variant="ghost"
            size={isLarge ? "sm" : "icon"}
            onClick={() => navigateMonth(1)}
            iconLabel="Next month"
          >
            {isLarge ? <span className="sr-only md:not-sr-only md:mr-1">Next</span> : null}
            <ChevronRight className={cn(isLarge ? "h-5 w-5" : "h-4 w-4")} />
          </Button>
          {showToday ? (
            <Button variant="outline" size="sm" onClick={goToToday}>
              Current month
            </Button>
          ) : null}
        </div>
      </div>

      <div
        className={cn(
          "grid grid-cols-7 gap-1 text-center text-muted-foreground",
          isLarge ? "text-sm" : "text-xs",
        )}
      >
        {DAYS.map((d, i) => (
          <div key={i} className="py-1">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: firstDay }).map((_, i) => (
          <div key={`pad-${i}`} className={cn(isLarge ? "h-10" : "h-8")} />
        ))}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const date = new Date(year, month - 1, day);
          // Build the date string from local components so timezone offsets
          // cannot shift the calendar day when comparing against backend dates.
          const dateString = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const entryId = entriesByDate.get(dateString);
          const isActive = entryId === activeEntryId;
          const isToday =
            date.getFullYear() === today.getFullYear() &&
            date.getMonth() === today.getMonth() &&
            date.getDate() === today.getDate();

          return (
            <div
              key={day}
              className={cn("flex items-center justify-center", isLarge ? "h-10" : "h-8")}
            >
              {entryId ? (
                <Link
                  href={`/journal/${entryId}`}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex items-center justify-center rounded-full transition-colors",
                    isLarge ? "h-9 w-9 text-base" : "h-7 w-7 text-sm",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "bg-primary/10 text-primary hover:bg-primary/20",
                  )}
                >
                  {day}
                </Link>
              ) : (
                <span
                  className={cn(
                    "flex items-center justify-center rounded-full transition-colors",
                    isLarge ? "h-9 w-9 text-base" : "h-7 w-7 text-sm",
                    isToday
                      ? "border border-border font-medium text-foreground"
                      : "text-muted-foreground",
                  )}
                >
                  {day}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
