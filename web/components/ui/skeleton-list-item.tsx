import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";

/**
 * `<SkeletonListItem>` — single list-row placeholder.
 *
 * Two-thirds title + one-row subtitle + small icon circle. Sized
 * for the dashboard's task / journal / activity rows.
 */
export function SkeletonListItem({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      className={cn("flex items-center gap-3 px-4 py-3", className)}
    >
      <Skeleton className="h-9 w-9 rounded-full" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-1/3" />
      </div>
      <Skeleton className="h-6 w-12" />
    </div>
  );
}
