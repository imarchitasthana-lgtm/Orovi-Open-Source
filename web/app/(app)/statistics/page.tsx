import type { Metadata } from "next";

import { StatisticsClient } from "./components/statistics-client";

export const metadata: Metadata = {
  title: "Statistics & Insights | Orovi",
  description: "Understand your life at a glance with personal analytics.",
};

/**
 * `/statistics` — Statistics & Insights workspace.
 *
 * Mission Control's analytical center. Surfaces how productive the
 * user has been, where they spend their time, and what habits are
 * growing or declining.
 *
 * The page itself is a server component; data fetching lives in
 * `statistics-client.tsx` so the route can benefit from Suspense
 * and the TanStack Query cache.
 */
export default function StatisticsPage() {
  return <StatisticsClient />;
}
