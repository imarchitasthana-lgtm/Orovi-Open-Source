"use client";

import { SortAsc } from "lucide-react";

import { Label } from "@/components/ui/label";
import { SearchInput } from "@/components/ui/search-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { TaskFilters as TaskFiltersValue, TaskSortKey } from "@/lib/utils/tasks";

const statusTabs: { value: TaskFiltersValue["status"]; label: string }[] = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "archived", label: "Archived" },
];

const priorityOptions: { value: TaskFiltersValue["priority"]; label: string }[] = [
  { value: "all", label: "Any priority" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

const sortOptions: { value: TaskSortKey; label: string }[] = [
  { value: "priority", label: "Priority" },
  { value: "due_asc", label: "Deadline: soonest first" },
  { value: "due_desc", label: "Deadline: latest first" },
  { value: "title", label: "Title" },
  { value: "created_newest", label: "Newest first" },
];

export interface TaskFiltersProps {
  filters: TaskFiltersValue;
  onChange: (filters: TaskFiltersValue) => void;
  resultCount?: number;
  totalCount?: number;
}

export function TaskFilters({ filters, onChange, resultCount, totalCount }: TaskFiltersProps) {
  const update = <K extends keyof TaskFiltersValue>(key: K, value: TaskFiltersValue[K]) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <div className="space-y-5 rounded-xl border border-border/60 bg-card/50 p-5 shadow-elevation1">
      <div className="flex flex-col gap-4 md:flex-row md:items-end">
        <div className="flex-1 space-y-2">
          <Label htmlFor="task-search">Search tasks</Label>
          <SearchInput
            id="task-search"
            placeholder="Search by title or description…"
            value={filters.query}
            onChange={(value) => update("query", value)}
            onClear={() => update("query", "")}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="task-priority">Priority</Label>
          <Select value={filters.priority} onValueChange={(value) => update("priority", value as TaskFiltersValue["priority"])}>
            <SelectTrigger id="task-priority" className="w-full min-w-[160px] md:w-auto">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {priorityOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="task-sort">Sort</Label>
          <Select value={filters.sort} onValueChange={(value) => update("sort", value as TaskSortKey)}>
            <SelectTrigger id="task-sort" className="w-full min-w-[180px] md:w-auto">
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
      </div>

      <Tabs value={filters.status} onValueChange={(value) => update("status", value as TaskFiltersValue["status"])}>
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
          Showing {resultCount} of {totalCount} task{totalCount === 1 ? "" : "s"}
        </p>
      ) : null}
    </div>
  );
}
