"use client";

import { useEffect, useState } from "react";
import {
  BookOpen,
  Briefcase,
  CheckCircle2,
  Database,
  MessageSquare,
  Plug,
  Sparkles,
  User,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import type { DataCategory, DataDashboard } from "@/lib/api/privacy";
import { getDataDashboard } from "@/lib/api/privacy";
import { formatBytes } from "@/lib/utils/number";

import { SettingsCard } from "../../components/settings-card";

const categoryIcons: Record<string, React.ReactNode> = {
  memories: <Sparkles className="h-5 w-5" aria-hidden="true" />,
  journal: <BookOpen className="h-5 w-5" aria-hidden="true" />,
  tasks: <CheckCircle2 className="h-5 w-5" aria-hidden="true" />,
  projects: <Briefcase className="h-5 w-5" aria-hidden="true" />,
  reading: <BookOpen className="h-5 w-5" aria-hidden="true" />,
  conversations: <MessageSquare className="h-5 w-5" aria-hidden="true" />,
  services: <Plug className="h-5 w-5" aria-hidden="true" />,
  account: <User className="h-5 w-5" aria-hidden="true" />,
};

/**
 * Data Dashboard section.
 *
 * Summarizes the user's data footprint and shows how much exists.
 */
export function DataDashboardSection() {
  const [dashboard, setDashboard] = useState<DataDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getDataDashboard().then((d) => {
      if (!cancelled) {
        setDashboard(d);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <SettingsCard title="Data Dashboard" description="Loading your data summary...">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
        </SettingsCard>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <EmptyState
        title="Could not load dashboard"
        description="We could not retrieve your data summary right now. Please try again later."
        icon={Database}
      />
    );
  }

  return (
    <div className="space-y-6">
      <SettingsCard
        title="Data Dashboard"
        description="A quick view of the information stored in Orovi."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {dashboard.categories.map((category) => (
            <DataCard key={category.id} category={category} />
          ))}
        </div>
        <div className="mt-4 rounded-md border border-border/50 bg-muted/30 p-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">Total storage</p>
              <p className="text-xs text-muted-foreground">
                {dashboard.storage_supported
                  ? "Includes all data stored in your account."
                  : "Storage size will be available once the backend supports it."}
              </p>
            </div>
            <p className="text-lg font-semibold text-foreground">
              {formatBytes(dashboard.total_size_bytes)}
            </p>
          </div>
        </div>
      </SettingsCard>
    </div>
  );
}

function DataCard({ category }: { category: DataCategory }) {
  return (
    <div className="flex items-start gap-3 rounded-md border border-border/50 p-4 transition-colors hover:bg-accent/20">
      <div className="rounded-md bg-secondary p-2 text-muted-foreground">
        {categoryIcons[category.id] ?? <Database className="h-5 w-5" aria-hidden="true" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground">{category.label}</p>
        <p className="text-xs text-muted-foreground">
          {category.count} {category.count === 1 ? "item" : "items"}
        </p>
        {category.size_bytes !== null ? (
          <p className="text-xs text-muted-foreground">{formatBytes(category.size_bytes)}</p>
        ) : null}
      </div>
      <Badge variant="secondary">{category.count}</Badge>
    </div>
  );
}
