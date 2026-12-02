import { Skeleton } from "@/components/ui/skeleton";

export default function JournalLoading() {
  return <section role="status" aria-label="Loading journal" aria-busy="true" className="space-y-6">
    <span className="sr-only">Opening your journal…</span>
    <Skeleton className="h-8 w-48" />
    <Skeleton className="h-5 w-32" />
    <div className="min-h-80 space-y-4 rounded-2xl border border-border bg-card p-6">
      <Skeleton className="h-4 w-3/4" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-5/6" />
    </div>
  </section>;
}
