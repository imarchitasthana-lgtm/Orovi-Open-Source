import {
  BarChart3,
  BookMarked,
  BookOpen,
  Brain,
  CheckCircle2,
  FolderKanban,
  LayoutDashboard,
  MessageSquare,
  Palette,
  Plus,
  Settings,
  Target,
  User,
  Calendar,
  FileText,
  type LucideProps,
} from "lucide-react";
import type { ComponentType } from "react";

import { cn } from "@/lib/utils/cn";
import type { SearchHit } from "@/lib/api/search";
import { Badge } from "./badge";
import { Skeleton } from "./skeleton";

export const searchIconMap: Record<string, ComponentType<LucideProps>> = {
  Calendar,
  FileText,
  BarChart3,
  BookMarked,
  BookOpen,
  Brain,
  CheckCircle2,
  FolderKanban,
  LayoutDashboard,
  MessageSquare,
  Palette,
  Plus,
  Settings,
  Target,
  User,
};

export interface SearchResultItemProps {
  hit: SearchHit;
  className?: string;
}

export function SearchResultItem({ hit, className }: SearchResultItemProps) {
  const Icon = (hit.icon && searchIconMap[hit.icon]) ?? undefined;

  return (
    <div className={cn("flex w-full items-start gap-3", className)}>
      {Icon ? (
        <div className="mt-0.5 shrink-0 rounded-md bg-muted p-1.5 text-muted-foreground">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>
      ) : null}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-medium text-foreground">{hit.title}</span>
          <Badge
            variant="secondary"
            className="hidden shrink-0 text-[10px] leading-none lg:inline-flex"
          >
            {hit.category}
          </Badge>
        </div>
        {hit.subtitle ? (
          <p className="truncate text-xs text-muted-foreground">{hit.subtitle}</p>
        ) : null}
        {hit.preview ? (
          <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{hit.preview}</p>
        ) : null}
        {hit.breadcrumbs && hit.breadcrumbs.length > 0 ? (
          <p className="text-muted-foreground/80 mt-1 truncate text-xs">
            {hit.breadcrumbs.join(" / ")}
          </p>
        ) : null}
      </div>
      {hit.lastUpdated ? (
        <span className="text-muted-foreground/70 hidden shrink-0 text-xs sm:inline">
          {formatLastUpdated(hit.lastUpdated)}
        </span>
      ) : null}
    </div>
  );
}

export function SearchResultSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3 p-1">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-start gap-3">
          <Skeleton className="h-8 w-8 shrink-0 rounded-md" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

function formatLastUpdated(value: string): string {
  try {
    const date = new Date(value);
    return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(date);
  } catch {
    return value;
  }
}
