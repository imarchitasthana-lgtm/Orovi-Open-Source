import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";

import { SkeletonText } from "./skeleton-text";

/**
 * `<SkeletonCard>` — a Card-shaped loading placeholder.
 *
 * Use inside a Card grid while the real data is pending. The
 * layout mirrors `CardHeader` + `CardContent` so the transition
 * into a real Card does not cause layout shift.
 */
export function CardSkeleton({ className }: { className?: string }) {
  return (
    <Card className={cn("pointer-events-none", className)} aria-hidden="true">
      <CardHeader>
        <Skeleton className="h-4 w-1/3" />
        <SkeletonText lines={1} />
      </CardHeader>
      <CardContent>
        <SkeletonText lines={3} />
      </CardContent>
    </Card>
  );
}
