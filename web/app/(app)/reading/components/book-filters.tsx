"use client";

import { Grid3X3, LayoutList, SortAsc } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { SearchInput } from "@/components/ui/search-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { BookStatus } from "@/lib/api/reading";
import type { BookFilters as BookFiltersValue, BookSortKey } from "@/lib/utils/reading";

const statusTabs: { value: BookFiltersValue["status"]; label: string }[] = [
  { value: "all", label: "All" },
  { value: "currently_reading", label: "Reading" },
  { value: "want_to_read", label: "Want to read" },
  { value: "finished", label: "Finished" },
  { value: "recently_opened", label: "Recent" },
];

const sortOptions: { value: BookSortKey; label: string }[] = [
  { value: "recently_opened", label: "Recently opened" },
  { value: "title", label: "Title" },
  { value: "author", label: "Author" },
  { value: "progress_desc", label: "Most progress" },
  { value: "progress_asc", label: "Least progress" },
  { value: "finished_newest", label: "Recently finished" },
];

export type ViewMode = "grid" | "list";

export interface BookFiltersProps {
  filters: BookFiltersValue;
  onChange: (filters: BookFiltersValue) => void;
  view: ViewMode;
  onViewChange: (view: ViewMode) => void;
  resultCount?: number;
  totalCount?: number;
}

export function BookFilters({
  filters,
  onChange,
  view,
  onViewChange,
  resultCount,
  totalCount,
}: BookFiltersProps) {
  const update = <K extends keyof BookFiltersValue>(key: K, value: BookFiltersValue[K]) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <div className="space-y-4 rounded-lg border border-border bg-card p-4 shadow-elevation1">
      <div className="flex flex-col gap-4 md:flex-row md:items-end">
        <div className="flex-1 space-y-2">
          <Label htmlFor="book-search">Search library</Label>
          <SearchInput
            id="book-search"
            placeholder="Search by title, author, or tag…"
            value={filters.query}
            onChange={(value) => update("query", value)}
            onClear={() => update("query", "")}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="book-sort">Sort</Label>
          <Select value={filters.sort} onValueChange={(value) => update("sort", value as BookSortKey)}>
            <SelectTrigger id="book-sort" className="w-full min-w-[180px] md:w-auto">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {sortOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={view === "grid" ? "default" : "outline"}
            size="icon"
            iconLabel="Grid view"
            onClick={() => onViewChange("grid")}
          >
            <Grid3X3 aria-hidden="true" className="h-5 w-5" />
          </Button>
          <Button
            variant={view === "list" ? "default" : "outline"}
            size="icon"
            iconLabel="List view"
            onClick={() => onViewChange("list")}
          >
            <LayoutList aria-hidden="true" className="h-5 w-5" />
          </Button>
        </div>
      </div>

      <Tabs
        value={filters.status}
        onValueChange={(value) => update("status", value as BookStatus | "all" | "recently_opened")}
      >
        <TabsList variant="bar">
          {statusTabs.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {typeof resultCount === "number" && typeof totalCount === "number" ? (
        <p className="flex items-center gap-2 text-xs text-muted-foreground" aria-live="polite">
          <SortAsc aria-hidden="true" className="h-3.5 w-3.5" />
          Showing {resultCount} of {totalCount} book{totalCount === 1 ? "" : "s"}
        </p>
      ) : null}
    </div>
  );
}
