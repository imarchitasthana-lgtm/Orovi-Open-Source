"use client";

import { useState } from "react";

import { AIPermissionCard } from "./ai-permission-card";
import { ConnectedAppCard } from "./connected-app-card";
import { DataOverviewCard } from "./data-overview-card";
import { DeletionCard } from "./deletion-card";
import { ExportCard } from "./export-card";
import { MemoryTransparencyCard } from "./memory-transparency-card";
import { PrivacyEmptyState } from "./privacy-empty-state";
import { PrivacyHero } from "./privacy-hero";
import { SecurityCard } from "./security-card";

import type {
  AIPermissionToggle,
  AIProfileKind,
  DataCategory,
  ExportStrategyKind,
  TrustCenterHomeView,
} from "@/lib/trust/types";
import { deriveDeletionPlan } from "@/lib/trust/derive-deletion-plan";

import { cn } from "@/lib/utils/cn";

/**
 * Trust Center hub — composes every section into one calm
 * hierarchy. The order matters:
 *   1. Hero — anchors "your data is yours"
 *   2. Data overview — what exists, where it lives
 *   3. AI permissions — what AI may do
 *   4. Memory transparency — what AI remembers
 *   5. Connected apps — third-party integrations
 *   6. Security — devices, logins, sessions
 *   7. Export — leave-with-data flow
 *   8. Deletion — danger zone
 */
export function PrivacyHome({
  view,
  now,
  className,
}: {
  view: TrustCenterHomeView;
  now: Date;
  className?: string;
}) {
  const [strategy, setStrategy] = useState<ExportStrategyKind>("curated");
  const onProfileChange = (_next: AIProfileKind) => undefined;
  void onProfileChange;
  const onPermissionChange = (
    _category: DataCategory,
    _next: AIPermissionToggle,
  ) => undefined;
  void onPermissionChange;

  if (view.empty.variant === "first_signin") {
    return <PrivacyEmptyState variant={view.empty.variant} />;
  }

  return (
    <div className={cn("grid gap-8", className)}>
      <PrivacyHero view={view} />

      <section className="grid gap-8 lg:grid-cols-2">
        <DataOverviewCard records={view.storage} now={now} />
        <AIPermissionCard
          view={{
            permissions: view.permissions,
            default_profile: "concise",
            reminders: [],
          }}
          onChange={onPermissionChange}
          onProfileChange={onProfileChange}
        />
      </section>

      <section className="grid gap-8">
        <MemoryTransparencyCard
          view={{
            memories: view.recent_memories,
            total_count: view.recent_memories.length,
            visible_count: view.recent_memories.length,
            prune_count: 0,
            retention_until_iso: null,
          }}
          now={now}
        />
      </section>

      <section className="grid gap-8 lg:grid-cols-2">
        <SecurityCard
          view={{
            recent_events: view.recent_events,
            active_sessions: view.active_sessions,
            two_factor_enrolled: view.recent_events.some(
              (e) => e.kind === "two_factor_enrolled",
            ),
            suspicious_attempts: view.recent_events.filter(
              (e) => e.kind === "suspicious_login_observed",
            ).length,
          }}
          now={now}
        />
        <section className="grid gap-3">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Connected apps
          </p>
          {view.connections.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border bg-card/20 p-4 text-center text-xs text-muted-foreground">
              No third-party integrations yet. Connect from inside any
              feature when you're ready.
            </p>
          ) : (
            view.connections.map((c) => (
              <ConnectedAppCard key={c.id} app={c} />
            ))
          )}
        </section>
      </section>

      <section className="grid gap-8 lg:grid-cols-2">
        <ExportCard view={{ plan: { ...emptyExportPlan(), strategy }, concerns: [] }} onStrategyChange={setStrategy} />
        <DeletionCard plan={deriveDeletionPlan("ai_memory_clear")} />
      </section>
    </div>
  );
}

function emptyExportPlan() {
  return {
    strategy: "curated" as ExportStrategyKind,
    choices: [],
    total_categories: 0,
    total_size_label: "about 0 KB",
    estimated_at_label: "less than a minute",
    contains_description: "",
  };
}
