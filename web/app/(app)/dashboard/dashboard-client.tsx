"use client";

import { AdaptivePlanner } from "@/components/planner";
import { DashboardPersonalized } from "./dashboard-personalized";
import Link from "next/link";

/**
 * `/dashboard` — Mission Control.
 *
 * This file replaces the prior sectionlist-based client with the
 * widget framework: every widget is user-arrangeable, multiple
 * workspaces coexist, and a /dashboard/workspaces editor manages
 * the lot.
 */
export function DashboardClient() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 text-sm">
        <span>Use the parts of Orovi that help you today.</span>
        <Link href="/getting-started" className="font-medium underline">
          Getting started
        </Link>
      </div>
      <DashboardPersonalized />
      <AdaptivePlanner />
    </div>
  );
}
