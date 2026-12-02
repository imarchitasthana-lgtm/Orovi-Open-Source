import { PageLoading } from "@/components/ui/loading-states";

/**
 * `/statistics` loading shell.
 *
 * Rendered automatically by Next.js while the statistics client
 * fetches and aggregates data from existing endpoints.
 */
export default function StatisticsLoading() {
  return <PageLoading label="Loading insights…" description="Crunching your numbers" />;
}
