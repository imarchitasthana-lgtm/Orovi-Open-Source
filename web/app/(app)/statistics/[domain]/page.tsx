import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { StatisticsDetailClient } from "./components/statistics-detail-client";

const validDomains = ["tasks", "journal", "reading", "ai"] as const;
type ValidDomain = (typeof validDomains)[number];

interface StatisticsDetailPageProps {
  params: Promise<{ domain: string }>;
}

const domainTitles: Record<ValidDomain, string> = {
  tasks: "Task Completion",
  journal: "Journal Activity",
  reading: "Reading Progress",
  ai: "AI Usage",
};

export async function generateMetadata({ params }: StatisticsDetailPageProps): Promise<Metadata> {
  const { domain } = await params;
  const title = validDomains.includes(domain as ValidDomain)
    ? `${domainTitles[domain as ValidDomain]} | Orovi`
    : "Statistics | Orovi";
  return { title };
}

/**
 * `/statistics/[domain]` — Drill-down page for a single metric.
 *
 * Valid domains: `tasks`, `journal`, `reading`, `ai`.
 * Unknown domains render a 404.
 */
export default async function StatisticsDetailPage({ params }: StatisticsDetailPageProps) {
  const { domain } = await params;

  if (!validDomains.includes(domain as ValidDomain)) {
    notFound();
  }

  return <StatisticsDetailClient domain={domain as ValidDomain} />;
}
